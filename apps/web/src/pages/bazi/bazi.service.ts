import { Service } from '@rabjs/react';
import { baziInputSchema, type BirthProfile, type BaziPreview, type BaziQuery, type BaziSnapshot, type BaziViewSnapshot, type ChartRecord, type ChartRecordSummary } from '@dongxuan/dto';
import { api } from '@/api/client';
import { getChart, listAllCharts, patchChart, reviseChart } from '@/api/charts';
import { PagedList } from '@/lib/paged-list';
import { errorMessage, monthNow, today } from '@/lib/format';
import { DialogService } from '@/services/dialog.service';

export class BaziService extends Service {
  chart: ChartRecord | null = null;
  charts: ChartRecordSummary[] = [];
  views = new PagedList<BaziViewSnapshot>();
  birth: BirthProfile = {calendar:'solar'};
  title = ''; relation = ''; remark = '';
  daySect: 1 | 2 = 1; yunSect: 1 | 2 = 2; standardConfirmed = false;
  preview: BaziPreview | null = null;
  saved: BaziSnapshot | null = null;
  error = ''; notice = ''; pending = false; loading = true; editing = false; editingMeta = false; focus = false;
  tab = 'board'; mode: 'natal' | 'day' | 'years' | 'months' | 'decade' = 'natal';
  date = today(); start = monthNow(); count = 1; year = new Date().getFullYear(); decade = 1;
  _version = 0; _busy = false;
  _saveKey = ''; _saveFingerprint = '';
  get base() { return this.chart?.baziBaseSnapshot ?? null; }
  get natal() { return this.saved ? (this.saved.kind === 'base' ? this.saved.result : this.saved.result.natal) : this.preview?.result.natal ?? this.base?.result; }
  get result() { return this.saved?.kind === 'view' ? this.saved.result : this.preview?.result; }
  get text() { return this.saved?.text ?? this.preview?.text ?? this.base?.text ?? ''; }
  get stale() { return this.chart?.staleSystems?.includes('bazi') ?? false; }
  get query(): BaziQuery | null {
    if(this.mode==='natal') return null;
    if(this.mode==='day') return {mode:'day',date:this.date};
    if(this.mode==='months') return {mode:'months',startMonth:this.start,count:this.count};
    if(this.mode==='years') return {mode:'years',years:[this.year]};
    return {mode:'decade',index:this.decade};
  }
  async open(id?:string,snapshot?:string,initialChart?:ChartRecord) {
    const cached=id && initialChart?.id===id ? initialChart : null;
    const v=++this._version; this.loading=!cached; this.error=''; this.preview=null; this.saved=null;
    try {
      const chart=id ? cached ?? await getChart(id) : null;
      if(v!==this._version) return;
      this.chart=chart;
      if(chart) {
        this.title=chart.title; this.relation=chart.relation ?? ''; this.remark=chart.remark ?? '';
        this.birth={...(chart.birthProfile ?? chart.baziBaseSnapshot?.input ?? chart.baseSnapshot?.input ?? chart)};
        this.daySect=chart.baziBaseSnapshot?.input.daySect ?? 1; this.yunSect=chart.baziBaseSnapshot?.input.yunSect ?? 2;
        this.standardConfirmed=Boolean(chart.baziBaseSnapshot && !this.stale);
        const now=Date.now(),currentDecade=chart.baziBaseSnapshot?.result.decades.find(decade=>Date.parse(decade.from)<=now&&now<Date.parse(decade.to));
        if(currentDecade)this.decade=currentDecade.index;
        this.views.reload(`/api/v2/charts/${id}/views?system=bazi`);
        if(snapshot) {
          const saved=await api<BaziSnapshot>(`/api/v2/snapshots/${snapshot}`);
          if(v!==this._version) return;
          if(saved.system!=='bazi'||saved.chartId!==id) throw Error('保存盘面不属于当前八字命盘');
          this.saved=saved;
          if(saved.kind==='view') {this.useQuery(saved.query);const decadeIndex=saved.result.segments[0]?.decadeIndex;if(decadeIndex)this.decade=decadeIndex;}
        }
      } else {
        const charts=await listAllCharts(); if(v===this._version) this.charts=charts;
      }
    } catch(e) {if(v===this._version) this.error=errorMessage(e);}
    finally {if(v===this._version) this.loading=false;}
  }
  cancel(){this._version++;this.views.cancel();}
  setBirth(birth:BirthProfile){this.birth=birth;this.standardConfirmed=false;}
  useQuery(q:BaziQuery){this.mode=q.mode;if(q.mode==='day')this.date=q.date;if(q.mode==='months'){this.start=q.startMonth;this.count=q.count;}if(q.mode==='years')this.year=q.years[0];if(q.mode==='decade')this.decade=q.index;}
  invalidate(){this._version++;this.preview=null;this.saved=null;this.pending=false;this.error='';}
  setMode(mode:typeof this.mode){this.invalidate();this.mode=mode;}
  selectDecade(index:number){
    this.invalidate();this.mode='decade';this.decade=index;
    const decade=this.natal?.decades.find(item=>item.index===index);
    if(decade){
      const first=Number(decade.from.slice(0,4)),last=Number(decade.to.slice(0,4));
      this.year=Math.min(last,Math.max(first,this.year));
      this.start=`${this.year}-${this.start.slice(5,7)}`;
    }
  }
  async selectYear(year:number){
    this.invalidate();this.mode='years';this.year=year;this.start=`${year}-${this.start.slice(5,7)}`;
    await this.calculate();
  }
  async selectMonth(month:string){
    this.invalidate();this.mode='months';this.start=month;this.count=1;this.year=Number(month.slice(0,4));
    await this.calculate();
  }
  edit(){this.editing=true;this.saved=null;this.preview=null;}
  async cast():Promise<string|null> {
    if(this._busy)return null;
    this.error='';
    const parsed=baziInputSchema.safeParse({...this.birth,title:this.title,system:'bazi',calendar:this.birth.calendar || 'solar',timeStandard:this.standardConfirmed?'UTC+08:00':'',daySect:this.daySect,yunSect:this.yunSect});
    if(!parsed.success){this.error='请填写称呼、有效出生日期、性别与具体钟点，并确认 UTC+08:00 标准时间。';return null;}
    const body=this.chart?{...parsed.data,revision:this.chart.revision}:parsed.data;
    const fp=JSON.stringify(body);
    if(fp!==this._saveFingerprint){this._saveKey=crypto.randomUUID();this._saveFingerprint=fp;}
    if(this.chart?.baziBaseSnapshot && !await this.resolve(DialogService).confirm('按当前资料和规则重新排八字？旧盘与笔记会保留。若出生资料改变，紫微盘将标记需重排。'))return null;
    this._busy=true;this.pending=true;
    try {
      const chart=await api<ChartRecord>(this.chart?`/api/v2/charts/${this.chart.id}/systems/bazi`:'/api/v2/charts',{method:'POST',headers:{'Idempotency-Key':this._saveKey},body:JSON.stringify(body)});
      this.chart=chart;this.editing=false;this.mode='natal';this.invalidate();this.notice='八字已保存；紫微与历史盘面独立保留';
      return chart.id;
    }catch(e){this.error=errorMessage(e);return null;}finally{this._busy=false;this.pending=false;}
  }
  async calculate(){
    if(!this.chart || !this.query || this._busy)return;
    const v=++this._version;this.pending=true;this.error='';this.preview=null;this.saved=null;
    try {const p=await api<BaziPreview>(`/api/v2/charts/${this.chart.id}/bazi/views/preview`,{method:'POST',body:JSON.stringify(this.query)});if(v===this._version)this.preview=p;}
    catch(e){if(v===this._version)this.error=errorMessage(e);}finally{if(v===this._version)this.pending=false;}
  }
  async saveView():Promise<string|null>{
    if(!this.chart||!this.preview||this._busy)return null;
    this._busy=true;this.pending=true;this.error='';
    try {
      const saved=await api<BaziViewSnapshot>(`/api/v2/charts/${this.chart.id}/bazi/views`,{method:'POST',headers:{'Idempotency-Key':this.preview.previewToken},body:JSON.stringify({previewToken:this.preview.previewToken})});
      this.saved=saved;this.preview=null;this.views.reload();return saved.id;
    }catch(e){this.error=errorMessage(e);return null;}finally{this._busy=false;this.pending=false;}
  }
  async metadata(){
    if(!this.chart||this._busy)return;this._busy=true;this.pending=true;
    try{this.chart=await patchChart(this.chart.id,{revision:this.chart.revision,title:this.title,relation:this.relation,remark:this.remark});this.editingMeta=false;}
    catch(e){this.error=errorMessage(e);}finally{this._busy=false;this.pending=false;}
  }
  async archive(){
    if(!this.chart||this._busy)return;this._busy=true;
    try{this.chart=await patchChart(this.chart.id,{revision:this.chart.revision,archived:!this.chart.archivedAt});}
    catch(e){this.error=errorMessage(e);}finally{this._busy=false;}
  }
  async remove():Promise<boolean>{
    if(!this.chart||this._busy)return false;
    if(!await this.resolve(DialogService).confirm('删除整张命盘及其中两套体系的盘面？有笔记或引用时将阻止删除。'))return false;
    this._busy=true;
    try{await api(`/api/v2/charts/${this.chart.id}`,{method:'DELETE'});return true;}
    catch(e){this.error=errorMessage(e);return false;}finally{this._busy=false;}
  }
  async addZiwei():Promise<boolean>{
    if(!this.chart||this._busy)return false;
    this._busy=true;this.pending=true;
    try{this.chart=await reviseChart(this.chart.id,{...this.birth,title:this.chart.title,system:'ziwei',revision:this.chart.revision});return true;}
    catch(e){this.error=errorMessage(e);return false;}finally{this._busy=false;this.pending=false;}
  }
}
