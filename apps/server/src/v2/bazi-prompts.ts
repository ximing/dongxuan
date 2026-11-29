import type { BaziBaseSnapshot, BaziQuery, BaziViewSnapshot, PromptPreviewInput, PromptPreview } from '@dongxuan/dto';
import { owned } from './store.js';
import { readChart } from './charts.js';
import { baziSnapshotRecord } from './bazi-record.js';
import { assertBaziEngine } from './bazi.js';
import { createBaziView } from '../domain/bazi/index.js';

export async function baziPromptValues(userId:string,input:PromptPreviewInput,names:string[]) {
  const values:Record<string,string>={},sources:string[]=[],diagnostics:string[]=[],coverage:PromptPreview['coverage']=[];
  let chart=input.bindings.chartId?await readChart(userId,input.bindings.chartId):undefined;
  let base=chart?.baziBaseSnapshot ?? undefined, bound:BaziViewSnapshot|undefined;
  if(input.bindings.baziSnapshotId){
    const row=await owned('chart_snapshots',userId,input.bindings.baziSnapshotId);
    if(row.system!=='bazi')return {values,sources,coverage,diagnostics:['八字来源必须绑定八字快照']};
    const snapshot=baziSnapshotRecord(row);
    if(chart && snapshot.chartId!==chart.id)return {values,sources,coverage,diagnostics:['八字快照不属于所选命盘']};
    chart ??= await readChart(userId,snapshot.chartId);
    if(snapshot.kind==='base')base=snapshot;
    else{bound=snapshot;base=baziSnapshotRecord(await owned('chart_snapshots',userId,snapshot.baseSnapshotId)) as BaziBaseSnapshot;}
  }
  if(!base)return {values,sources,coverage,diagnostics:['请先为所选命盘排八字，不能用紫微附带四柱替代']};
  if(chart?.staleSystems?.includes('bazi') && !input.bindings.baziSnapshotId)diagnostics.push('出生资料已更新，请重排八字或明确选择历史版本');
  if(names.some(n=>n.startsWith('ziwei.')) && chart?.baseSnapshot){
    const z=chart.baseSnapshot.input,b=base.input;
    if(z.calendar!==b.calendar||z.date!==b.date||z.gender!==b.gender||z.timeIndex!==base.result.timeIndex||(z.isLeapMonth??false)!==b.isLeapMonth||chart.staleSystems?.length)diagnostics.push('紫微与八字采用不同出生资料，请先选择一致版本或重排');
  }
  values['bazi.chart']=base.text;values['bazi.natal']=base.text;
  values['bazi.decades']=base.text;
  values['bazi.current']=bound?.text??'';
  sources.push(`八字：${chart?.title}；基础快照 ${base.id}；lunar-typescript ${base.engineMeta.engineVersion}；适配器 ${base.engineMeta.adapterVersion}`);
  const query=(q:BaziQuery)=>{
    if(bound && JSON.stringify(bound.query)===JSON.stringify(q)) {sources.push('八字保存视图 '+bound.id+'，使用原始结果');return bound.result;}
    if(bound)throw Error('八字保存视图时间范围与本次参数不同，请清除绑定后重新取数');
    assertBaziEngine(base);
    return createBaziView(base.input,q);
  };
  for(const name of names.filter(n=>['bazi.current','bazi.months','bazi.years'].includes(n))){
    try{
      let q:BaziQuery;
      if(name==='bazi.current'){if(bound){if(bound.query.mode==='day' && input.asOfDate && input.asOfDate!==bound.query.date)throw Error('八字保存视图日期与本次参数不同，请清除绑定后重新取数');values[name]=bound.text;sources.push('八字保存视图 '+bound.id);continue;}if(!input.asOfDate)throw Error('请选择八字定位日期');q={mode:'day',date:input.asOfDate};}
      else if(name==='bazi.months'){if(!input.months)throw Error('请选择八字阳历月份范围');q={mode:'months',...input.months};}
      else{if(!input.years?.length)throw Error('请选择八字立春流年');q={mode:'years',years:input.years};}
      const r=query(q);values[name]=r.text;coverage.push(...r.segments.map(s=>({from:s.from,to:s.to,label:`八字 ${s.year}年 ${s.month}月`})));
    }catch(e){diagnostics.push(e instanceof Error?e.message:'八字资料生成失败');}
  }
  return {values,sources,coverage,diagnostics};
}
