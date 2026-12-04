import { afterAll,beforeAll,describe,it,expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { buildApp } from '../index.js';
import { migrate } from '../db/migrate.js';
import { getPool,closeDb } from '../db/index.js';
import { transaction } from './store.js';
const run=process.env.DONGXUAN_INTEGRATION==='1';
describe.skipIf(!run)('八字与紫微共享命盘',()=>{
  let app:Awaited<ReturnType<typeof buildApp>>;
  const users:string[]=[],cookies:string[]=[];
  const birth={system:'bazi',title:'双体系测试',calendar:'solar',date:'1992-02-02',clock:'12:00',gender:'男',timeStandard:'UTC+08:00',daySect:1,yunSect:2};
  const req=async(method:any,url:string,payload?:any,who=0,key?:string)=>{
    const r=await app.inject({method,url,payload,headers:{cookie:cookies[who]??'',...(key?{'idempotency-key':key}:{})}});
    return {status:r.statusCode,body:r.body?r.json():null};
  };
  beforeAll(async()=>{
    if(process.env.PG_HOST!=='127.0.0.1'||process.env.PG_PORT!=='55439')throw Error('isolated DB required');
    await migrate();await migrate();app=await buildApp();
    for(let i=0;i<2;i++){const r=await app.inject({method:'POST',url:'/api/auth/register',payload:{email:randomUUID()+'@example.test',password:'bazi-test-only-password'}});expect(r.statusCode).toBe(201);users.push(r.json().user.id);const c=r.headers['set-cookie'];cookies.push((Array.isArray(c)?c:[c]).map(v=>String(v).split(';')[0]).join('; '));}
  },30000);
  afterAll(async()=>{
    if(users.length)await transaction(async db=>{for(const id of users){for(const table of ['notes','operation_keys','meihua_drafts','prompt_templates','prompt_seed_state'])await db.query(`DELETE FROM ${table} WHERE user_id=$1`,[id]);await db.query("DELETE FROM chart_snapshots WHERE user_id=$1 AND kind='view'",[id]);await db.query('DELETE FROM chart_snapshots WHERE user_id=$1',[id]);await db.query('DELETE FROM charts WHERE user_id=$1',[id]);await db.query('DELETE FROM users WHERE id=$1',[id]);}});
    await app?.close();await closeDb();
  });
  let chart:any,oldBazi:any,saved:any,note:any;
  it('创建纯八字盘，重试不重复；不生成紫微结果',async()=>{
    const r=await req('POST','/api/v2/charts',birth,0,'create');expect(r.status,r.body).toBe(201);chart=r.body;oldBazi=chart.baziBaseSnapshot;
    expect(chart.baseSnapshot).toBeNull();expect(chart.systems).toEqual(['bazi']);expect(chart.baziBaseSnapshot.result.pillars).toHaveLength(4);
    expect((await req('POST','/api/v2/charts',birth,0,'create')).body.id).toBe(chart.id);
    expect((await req('POST','/api/v2/charts',{...birth,clock:'13:00'},0,'create')).status).toBe(409);
    expect((await req('GET','/api/v2/charts/'+chart.id,undefined,1)).status).toBe(404);
    expect((await req('POST',`/api/v2/charts/${chart.id}/bazi/views/preview`,{mode:'months',startMonth:'2024-02',count:1},1)).status).toBe(404);
  });
  it('同盘新增紫微，列表无重复，旧八字逐字保留',async()=>{
    const r=await req('POST',`/api/v2/charts/${chart.id}/revisions`,{...birth,system:'ziwei',timeIndex:6,revision:chart.revision});
    expect(r.status,r.body).toBe(200);chart=r.body;
    expect(chart.baseSnapshot.result.palaces).toHaveLength(12);expect(chart.baziBaseSnapshot).toEqual(oldBazi);
    expect(new Set(chart.systems)).toEqual(new Set(['ziwei','bazi']));
    const list=(await req('GET','/api/v2/charts')).body;expect(list.filter((c:any)=>c.id===chart.id)).toHaveLength(1);
  });
  it('按拥有的基础快照读取立春年对照，拒绝越权、错误体系和非法年份', async () => {
    const path = `/api/v2/snapshots/${oldBazi.id}/bazi/years`;
    const year = await req('GET', `${path}/2024`);
    expect(year.status).toBe(200);
    expect(year.body).toMatchObject({ year: 2024, from: '2024-02-04T16:27:07+08:00', pillar: { ganZhi: '甲辰', shiShen: '七杀' } });
    expect((await req('GET', `${path}/2024`, undefined, 1)).status).toBe(404);
    expect((await req('GET', `${path}/2099`)).status).toBe(400);
    expect((await req('GET', `${path}/1991`)).status).toBe(400);
    expect((await req('GET', `/api/v2/snapshots/${chart.baseSnapshot.id}/bazi/years/2024`)).status).toBe(404);
  });
  it('预览凭证隔离、保存幂等、笔记保护、两体系视图过滤',async()=>{
    const p=await req('POST',`/api/v2/charts/${chart.id}/bazi/views/preview`,{mode:'months',startMonth:'2024-02',count:1});expect(p.status,p.body).toBe(200);
    expect((await req('POST',`/api/v2/charts/${chart.id}/views`,{previewToken:p.body.previewToken})).status).toBe(409);
    const r=await req('POST',`/api/v2/charts/${chart.id}/bazi/views`,{previewToken:p.body.previewToken},0,'save');expect(r.status,r.body).toBe(201);saved=r.body;
    expect((await req('POST',`/api/v2/charts/${chart.id}/bazi/views`,{previewToken:p.body.previewToken},0,'save')).body.id).toBe(saved.id);
    expect(saved.result).toEqual(p.body.result);
    note=(await req('POST','/api/v2/notes',{snapshotId:saved.id,body:'旧八字运势笔记'})).body;
    expect((await req('DELETE','/api/v2/charts/'+chart.id)).status).toBe(409);
    expect((await req('GET',`/api/v2/charts/${chart.id}/views`)).body).toEqual([]);
    expect((await req('GET',`/api/v2/charts/${chart.id}/views?system=bazi`)).body[0].id).toBe(saved.id);
  });
  it('重排保留旧视图和笔记，失效旧预览，并标记另一体系资料过期',async()=>{
    const p=(await req('POST',`/api/v2/charts/${chart.id}/bazi/views/preview`,{mode:'day',date:'2024-03-01'})).body;
    const r=await req('POST',`/api/v2/charts/${chart.id}/systems/bazi`,{...birth,date:'1992-02-03',revision:chart.revision},0,'recast');expect(r.status,r.body).toBe(201);chart=r.body;
    expect(chart.staleSystems).toContain('ziwei');
    expect(chart.baziBaseSnapshot.id).not.toBe(oldBazi.id);
    expect((await req('GET','/api/v2/snapshots/'+saved.id)).body).toEqual(saved);
    expect((await req('GET','/api/v2/notes?snapshotId='+saved.id)).body.some((n:any)=>n.id===note.id)).toBe(true);
    expect((await req('POST',`/api/v2/charts/${chart.id}/bazi/views`,{previewToken:p.previewToken})).status).toBe(409);
    expect((await req('POST',`/api/v2/charts/${chart.id}/views/preview`,{mode:'day',date:'2024-03-01'})).status).toBe(409);
    expect((await req('POST',`/api/v2/charts/${chart.id}/systems/bazi`,{...birth,revision:1},0,'stale')).status).toBe(409);
  });
  it('数据库拒绝跨体系和跨命盘的 view 基础引用',async()=>{
    await expect(transaction(db=>db.query("INSERT INTO chart_snapshots(chart_id,user_id,system,kind,base_snapshot_id,input,rules,engine_meta,query,result,text,summary,provenance) VALUES($1,$2,'bazi','view',$3,'{}','{}','{}','{}','{}','','{}','test')",[chart.id,users[0],chart.baseSnapshot.id]))).rejects.toThrow();
    const count=await getPool().query("SELECT count(*)::int n FROM chart_snapshots WHERE chart_id=$1 AND system='bazi' AND kind='base' AND is_current",[chart.id]);expect(count.rows[0].n).toBe(1);
  });
  it('八字提示词采用独立来源，拒绝不同资料的联合引用和跨账号绑定',async()=>{
    const payload={draft:{title:'八字',system:'bazi',body:'{{bazi.natal}}\n{{bazi.months}}',inputsSchema:[],dataRequirements:[]},bindings:{chartId:chart.id},months:{startMonth:'2024-02',count:1}};
    const r=await req('POST','/api/v2/prompt-previews',payload);expect(r.body.diagnostics).toEqual([]);expect(r.body.text).toContain('八字本命');expect(r.body.coverage).toHaveLength(2);
    const mixed=await req('POST','/api/v2/prompt-previews',{...payload,draft:{...payload.draft,body:'{{ziwei.natal}} {{bazi.natal}}'}});expect(mixed.body.text).toBe('');expect(mixed.body.diagnostics.join()).toContain('不同出生资料');
    const old=await req('POST','/api/v2/prompt-previews',{draft:{...payload.draft,body:'{{bazi.current}}'},bindings:{chartId:chart.id,baziSnapshotId:saved.id}});expect(old.body.diagnostics).toEqual([]);expect(old.body.text).toBe(saved.text);
    expect((await req('POST','/api/v2/prompt-previews',{...payload,bindings:{baziSnapshotId:saved.id}},1)).status).toBe(404);
  });
});
