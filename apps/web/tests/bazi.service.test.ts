import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import type { ChartRecord, BaziPreview } from '@dongxuan/dto';
import { BaziService } from '../src/pages/bazi/bazi.service';
const originalFetch=globalThis.fetch;
afterEach(()=>{globalThis.fetch=originalFetch;});
const json=(v:unknown)=>new Response(JSON.stringify(v),{headers:{'content-type':'application/json'}});
function deferred(){let resolve!:(v:Response)=>void;const promise=new Promise<Response>(r=>{resolve=r;});return {promise,resolve};}
function service(){const s=new BaziService();s.chart={id:'one'} as ChartRecord;s.mode='months';s.start='2024-02';return s;}
test('八字快速切换月份只接受最后一次响应',async()=>{
 const s=service(),a=deferred(),b=deferred();let calls=0;
 globalThis.fetch=async()=>++calls===1?a.promise:b.promise;
 const first=s.calculate();s.start='2024-03';const second=s.calculate();
 a.resolve(json({previewToken:'old'}));await first;assert.equal(s.preview,null);assert.equal(s.pending,true);
 b.resolve(json({previewToken:'new'}));await second;assert.equal(s.preview?.previewToken,'new');assert.equal(s.pending,false);
});
test('回到本命后不接受在途八字运势响应',async()=>{
 const s=service(),a=deferred();globalThis.fetch=async()=>a.promise;
 const pending=s.calculate();s.setMode('natal');a.resolve(json({previewToken:'old'}));await pending;
 assert.equal(s.preview,null);assert.equal(s.mode,'natal');assert.equal(s.pending,false);
});
test('八字保存失败保留预览，重试沿用相同幂等键',async()=>{
 const s=service();s.preview={previewToken:'token'} as BaziPreview;const keys:string[]=[];
 globalThis.fetch=async(_url,init)=>{keys.push(new Headers(init?.headers).get('Idempotency-Key')!);throw Error('offline');};
 assert.equal(await s.saveView(),null);assert.equal(s.preview?.previewToken,'token');
 await s.saveView();assert.deepEqual(keys,['token','token']);assert.equal(s.pending,false);
});
test('体系切换复用当前命盘，不重复请求详情',async()=>{
 const s=new BaziService(),urls:string[]=[];
 const current={id:'chart-one',title:'合成盘',birthProfile:{calendar:'solar'}} as ChartRecord;
 globalThis.fetch=async url=>{urls.push(String(url));return json({items:[],hasMore:false,nextCursor:null});};
 await s.open(current.id,undefined,current);
 assert.equal(s.chart?.id,current.id);assert.equal(s.title,'合成盘');assert.equal(s.loading,false);
 assert.equal(urls.some(url=>url.endsWith('/api/v2/charts/chart-one')),false);
});
test('大运时间轴只选择区间并把流年流月查询交给服务端',async()=>{
 const s=new BaziService(),bodies:unknown[]=[];
 s.chart={id:'one',baziBaseSnapshot:{result:{decades:[{index:3,ganZhi:'甲子',from:'2020-06-01T00:00:00+08:00',to:'2030-06-01T00:00:00+08:00'}]}}} as ChartRecord;
 s.year=2098;s.start='2098-05';s.selectDecade(3);
 assert.equal(s.mode,'decade');assert.equal(s.decade,3);assert.equal(s.year,2030);assert.equal(s.start,'2030-05');
 globalThis.fetch=async(_url,init)=>{bodies.push(JSON.parse(String(init?.body)));return json({previewToken:'next',result:{natal:{},segments:[]}});};
 await s.selectYear(2027);assert.equal(s.mode,'years');assert.equal(s.start,'2027-05');
 await s.selectMonth('2027-08');assert.equal(s.mode,'months');assert.equal(s.count,1);
 assert.deepEqual(bodies,[{mode:'years',years:[2027]},{mode:'months',startMonth:'2027-08',count:1}]);
});
