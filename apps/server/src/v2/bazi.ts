import { createHash, randomUUID } from 'node:crypto';
import type { BaziInput, BaziNatalResult, BaziQuery, BaziPreview, BaziViewResult, BaziViewSnapshot, BaziSnapshot } from '@dongxuan/dto';
import { createBaziNatal, createBaziView, describeBaziYear, matchesBaziEngine } from '../domain/bazi/index.js';
import { AppError } from '../errors.js';
import { transaction, json, owned } from './store.js';
import { readChart } from './charts.js';
import { baziSnapshotRecord } from './bazi-record.js';
const hash = (x: unknown) => createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function assertBaziEngine(base: Pick<BaziSnapshot,'engineMeta'>) {
  if (!matchesBaziEngine(base.engineMeta)) throw AppError.of(409,'ENGINE_CHANGED','这张八字盘是旧引擎结果，只能阅读，请重新排盘后查询运势');
}

export async function readBaziYear(userId: string, snapshotId: string, year: number) {
  const row = await owned('chart_snapshots', userId, snapshotId);
  if (row.system !== 'bazi' || row.kind !== 'base') throw AppError.of(404, 'NOT_FOUND', '没有找到这份八字基础盘');
  if (row.stale) throw AppError.of(409, 'STALE_INPUT', '出生资料已更新，请重排八字');
  assertBaziEngine({ engineMeta: row.engine_meta });
  return describeBaziYear(row.result as BaziNatalResult, year);
}
export async function saveBaziBase(userId: string, input: BaziInput, key: string, chartId?: string, revision?: number) {
  if (!key || key.length > 128) throw AppError.of(400,'VALIDATION','请提供有效幂等键');
  const fingerprint = hash({input,chartId,revision}), scope = 'bazi-base';
  return transaction(async db => {
    await db.query('SELECT pg_advisory_xact_lock(hashtext($1))',[userId+scope+key]);
    const previous = (await db.query('SELECT * FROM operation_keys WHERE user_id=$1 AND scope=$2 AND key=$3',[userId,scope,key])).rows[0];
    if (previous) {
      if (previous.fingerprint !== fingerprint) throw AppError.of(409,'CONFLICT','幂等键已用于其他输入');
      return readChart(userId,previous.resource_id,db);
    }
    const result = createBaziNatal(input);
    if (chartId) {
      const r = (await db.query('SELECT * FROM charts WHERE id=$1 AND user_id=$2 FOR UPDATE',[chartId,userId])).rows[0];
      if (!r) throw AppError.of(404,'NOT_FOUND','没有找到这份资料');
      if (revision !== r.revision) throw AppError.of(409,'CONFLICT','资料已修改，请刷新后重试');
      const changed = r.calendar !== input.calendar || r.date_str !== input.date || r.gender !== input.gender || r.time_index !== result.timeIndex || r.is_leap_month !== input.isLeapMonth;
      if (changed) await db.query("UPDATE chart_snapshots SET stale=true WHERE chart_id=$1 AND user_id=$2 AND kind='base' AND is_current AND system='ziwei'",[chartId,userId]);
      await db.query("UPDATE chart_snapshots SET is_current=false WHERE chart_id=$1 AND user_id=$2 AND kind='base' AND is_current AND system='bazi'",[chartId,userId]);
      await db.query('UPDATE charts SET title=$3,calendar=$4,date_str=$5,gender=$6,time_index=$7,is_leap_month=$8,birth_profile=$9,revision=revision+1,updated_at=now() WHERE id=$1 AND user_id=$2',[chartId,userId,input.title,input.calendar,input.date,input.gender,result.timeIndex,input.isLeapMonth,json({...input,timeIndex:result.timeIndex})]);
    } else {
      const r = await db.query("INSERT INTO charts(user_id,title,calendar,date_str,time_index,gender,is_leap_month,system,migration_status,birth_profile) VALUES($1,$2,$3,$4,$5,$6,$7,'bazi','ready',$8) RETURNING id",[userId,input.title,input.calendar,input.date,result.timeIndex,input.gender,input.isLeapMonth,json({...input,timeIndex:result.timeIndex})]);
      chartId = r.rows[0].id;
    }
    await db.query("INSERT INTO chart_snapshots(chart_id,user_id,system,kind,input,rules,engine_meta,result,text,summary,provenance) VALUES($1,$2,'bazi','base',$3,$4,$5,$6,$7,$8,'服务端八字计算；旧版本保留')",[chartId,userId,json(input),json(result.rules),json(result.engineMeta),json(result),result.text,json({time:input.clock,lunarDate:result.lunarDate})]);
    await db.query('INSERT INTO operation_keys(user_id,scope,key,resource_id,fingerprint) VALUES($1,$2,$3,$4,$5)',[userId,scope,key,chartId,fingerprint]);
    return readChart(userId,chartId!,db);
  });
}
type Pending = { userId:string; chartId:string; baseId:string; expires:number; fingerprint:string; result:BaziViewResult };
const pending = new Map<string,Pending>();
export async function previewBazi(userId:string,chartId:string,query:BaziQuery):Promise<BaziPreview> {
  const chart = await readChart(userId,chartId), base = chart.baziBaseSnapshot;
  if (!base) throw AppError.of(409,'INCOMPLETE','请先为这张命盘排八字');
  if (chart.staleSystems?.includes('bazi')) throw AppError.of(409,'STALE_INPUT','出生资料已更新，请重排八字');
  assertBaziEngine(base);
  const result = createBaziView(base.input,query), fingerprint = hash({baseId:base.id,result});
  for (const [k,v] of pending) if(v.expires < Date.now()) pending.delete(k);
  if(pending.size >= 1000) throw AppError.of(429,'LIMIT','预览过多，请稍后再试');
  const token = randomUUID(), expires = Date.now()+15*60000;
  pending.set(token,{userId,chartId,baseId:base.id,result,fingerprint,expires});
  return {previewToken:token,result,text:result.text,fingerprint,expiresAt:new Date(expires).toISOString()};
}
export async function saveBaziView(userId:string,chartId:string,token:string,key?:string):Promise<BaziViewSnapshot> {
  const p = pending.get(token);
  if(!p || p.userId!==userId || p.chartId!==chartId || p.expires<Date.now()) throw AppError.of(409,'PREVIEW_EXPIRED','预览已过期或不属于当前命盘');
  if(key && key.length>128) throw AppError.of(400,'VALIDATION','幂等键过长');
  return transaction(async db => {
    await db.query('SELECT id FROM charts WHERE id=$1 AND user_id=$2 FOR UPDATE',[chartId,userId]);
    const c=await readChart(userId,chartId,db), base=c.baziBaseSnapshot;
    if(!base || base.id!==p.baseId || c.staleSystems?.includes('bazi')) throw AppError.of(409,'CONFLICT','基础盘已变化，请重新预览');
    assertBaziEngine(base);
    const op=key||token, scope='bazi-view';
    await db.query('SELECT pg_advisory_xact_lock(hashtext($1))',[userId+scope+op]);
    const prev=(await db.query('SELECT * FROM operation_keys WHERE user_id=$1 AND scope=$2 AND key=$3',[userId,scope,op])).rows[0];
    if(prev) {
      if(prev.fingerprint!==p.fingerprint) throw AppError.of(409,'CONFLICT','幂等键已用于其他预览');
      return baziSnapshotRecord(await owned('chart_snapshots',userId,prev.resource_id,db)) as BaziViewSnapshot;
    }
    const r=await db.query("INSERT INTO chart_snapshots(chart_id,user_id,system,kind,base_snapshot_id,input,rules,engine_meta,query,result,text,summary,provenance) VALUES($1,$2,'bazi','view',$3,$4,$5,$6,$7,$8,$9,$10,'已验证的八字服务端预览') RETURNING *",[chartId,userId,base.id,json(base.input),json(base.rules),json(base.engineMeta),json(p.result.query),json(p.result),p.result.text,json({title:'八字运势'})]);
    await db.query('INSERT INTO operation_keys(user_id,scope,key,resource_id,fingerprint) VALUES($1,$2,$3,$4,$5)',[userId,scope,op,r.rows[0].id,p.fingerprint]);
    return baziSnapshotRecord(r.rows[0]) as BaziViewSnapshot;
  });
}
