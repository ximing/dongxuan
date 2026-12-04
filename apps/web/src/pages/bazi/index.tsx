import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { bindServices, observer, useService } from '@rabjs/react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import type { BaziNatalResult, BaziViewResult, ChartRecord, ChartRecordSummary } from '@dongxuan/dto';
import { SystemTabs } from '../chart/system-tabs';
import { BirthFields } from '@/components/birth-fields';
import { CopyButton, Empty, ErrorBanner } from '@/components/chrome';
import { Notes } from '@/components/notes';
import { Pagination } from '@/components/pagination';
import { ActionMenu, Button, ButtonLink, Checkbox, DatePicker, Disclosure, Input, MonthPicker, Select, Textarea } from '@/components/ui';
import { BaziService } from './bazi.service';
import { ElementLegend, ElementRun, GanZhi, GanZhiRun } from './ganzhi';
import { LuckSubtimeline, RelationList, SegmentDetails } from './luck-panels';
import { BaziGlossary, ReadingGuide, TenGod } from './learning-panels';
import type { ReadingStep } from './learning';
import { LuckComparison } from './luck-comparison';

const READING_TABS = [['board', '四柱盘'], ['text', '文字盘'], ['views', '已保存视图'], ['notes', '随手记']];
const MODES = [['natal', '本命'], ['decade', '大运'], ['years', '流年'], ['months', '流月'], ['day', '指定日定位']] as const;
const MODE_LABELS = { decade: '大运', years: '流年', months: '流月', day: '指定日定位' };

function formatTime(value: string) {
  return value.length >= 16 ? value.slice(0, 16).replace('T', ' ') : value;
}

function NatalBoard({ natal, step }: { natal: BaziNatalResult; step: ReadingStep | null }) {
  return <section className="bazi-board" aria-label="八字四柱">
    <ElementLegend />
    <div className="bazi-board-scroll">
      <table>
        <thead><tr>{natal.pillars.map(pillar => <th key={pillar.name} className={pillar.name === '日柱' ? 'day-master' : ''} scope="col">{pillar.name}</th>)}</tr></thead>
        <tbody>
          <tr className="bazi-ten-gods" id="bazi-guide-clues" tabIndex={-1}>{natal.pillars.map(pillar => <td key={pillar.name}
            className={pillar.name === '日柱' ? 'day-master' : ''} data-guide-focus={step === 'clues' && pillar.name !== '日柱' || undefined}>
            <TenGod term={pillar.shiShen} place={`本命${pillar.name}天干${pillar.gan}`} />
          </td>)}</tr>
          <tr className="bazi-stems">{natal.pillars.map(pillar => {
            const day = pillar.name === '日柱', month = pillar.name === '月柱';
            return <td key={pillar.name} className={day ? 'day-master' : ''}>
              <span id={day ? 'bazi-guide-day' : undefined} tabIndex={day ? -1 : undefined} data-guide-focus={day && step === 'day' || undefined}><GanZhi char={pillar.gan} size="lg" /></span>
              <span id={month ? 'bazi-guide-month' : undefined} tabIndex={month ? -1 : undefined} data-guide-focus={month && step === 'month' || undefined}><GanZhi char={pillar.zhi} size="lg" /></span>
            </td>;
          })}</tr>
          <tr className="bazi-hidden">{natal.pillars.map(pillar => <td key={pillar.name} className={pillar.name === '日柱' ? 'day-master' : ''}>
            {pillar.hidden.map(item => <span key={item.gan}><GanZhi char={item.gan} size="sm" /><TenGod term={item.shiShen}
              place={`本命${pillar.name}地支${pillar.zhi}藏干${item.gan}`} /></span>)}
          </td>)}</tr>
        </tbody>
      </table>
    </div>
    <Disclosure className="bazi-board-details" summary="纳音、五行、十二长生与旬空">
      <div className="bazi-extra-grid">{natal.pillars.map(pillar => <section key={pillar.name}>
        <h3>{pillar.name}</h3>
        <dl>
          <div><dt>纳音</dt><dd><ElementRun text={pillar.naYin} /></dd></div>
          <div><dt>五行</dt><dd><ElementRun text={pillar.wuXing} /></dd></div>
          <div><dt>长生</dt><dd>{pillar.diShi}</dd></div>
          <div><dt>旬空</dt><dd><GanZhiRun value={pillar.xunKong} /></dd></div>
        </dl>
      </section>)}</div>
    </Disclosure>
    <RelationList title="本命干支关系" relations={natal.relations ?? []} highlighted={step === 'clues'} />
  </section>;
}

function LuckSection({ natal, mode, activeDecade, current, highlight, onSelect, comparison }: {
  natal: BaziNatalResult;
  mode: BaziService['mode'];
  activeDecade: number;
  current?: number;
  highlight: boolean;
  onSelect: (index: number) => void;
  comparison: ReactNode;
}) {
  const selected = mode !== 'natal' && mode !== 'day' ? activeDecade : undefined;
  const guideTarget = selected ?? current;
  const timeline = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const strip = timeline.current;
    const target = strip?.querySelector<HTMLElement>('[data-guide-focus]');
    if (!highlight || !strip || !target) return;
    const offset = target.getBoundingClientRect().left - strip.getBoundingClientRect().left;
    strip.scrollLeft += offset - (strip.clientWidth - target.offsetWidth) / 2;
  }, [highlight, guideTarget]);
  return <section className="bazi-luck section-space" aria-labelledby="bazi-luck-heading"
    id={guideTarget === undefined ? 'bazi-guide-luck' : undefined} tabIndex={guideTarget === undefined ? -1 : undefined}>
    <div className="bazi-section-heading">
      <div><h2 id="bazi-luck-heading">起运与大运</h2><p>选择一柱大运，可继续查看对应运势。</p></div>
      <span className="tag">{natal.yun.forward ? '顺排' : '逆排'}</span>
    </div>
    <div className="bazi-yun-summary">
      <div><span>出生后起运</span><strong>{natal.yun.years} 年 {natal.yun.months} 月 {natal.yun.days} 日 {natal.yun.hours} 小时</strong></div>
      <div data-guide-focus={highlight && guideTarget === undefined || undefined}><span>首次交运</span><strong><time dateTime={natal.yun.start}>{natal.yun.start.slice(0, 19).replace('T', ' ')}</time></strong><small>按所填钟点推算</small></div>
      <div><span>大运排布</span><strong>{natal.yun.forward ? '顺行' : '逆行'}</strong><small>每十个公历年一运</small></div>
    </div>
    <Disclosure className="bazi-yun-basis" summary="起运依据">
      <p>所取节令：{natal.yun.term} <time dateTime={natal.yun.termTime}>{formatTime(natal.yun.termTime)}</time>；算法 {natal.rules.yunSect}。大运按十个公历年推移，闰日落至目标月末。</p>
    </Disclosure>
    <div className="bazi-decades" aria-label="大运时间轴" ref={timeline}>{natal.decades.map(decade => <Button
      key={decade.index}
      id={guideTarget === decade.index ? 'bazi-guide-luck' : undefined}
      data-guide-focus={highlight && guideTarget === decade.index || undefined}
      className={selected === decade.index ? 'bazi-decade active' : 'bazi-decade'}
      aria-pressed={selected === decade.index}
      onClick={() => onSelect(decade.index)}
    >
      <GanZhiRun value={decade.ganZhi} size="md" />
      <small>{decade.index === current ? '当前 · ' : ''}第 {decade.index} 步</small>
      <span className="bazi-decade-interval"><time dateTime={decade.from}>{decade.from.slice(0, 10)}</time> 至 <time dateTime={decade.to}>{decade.to.slice(0, 10)}</time></span>
    </Button>)}</div>
    {comparison}
  </section>;
}

function FortuneResult({ result, highlight }: { result: BaziViewResult; highlight: boolean }) {
  return <section className="bazi-results section-space" aria-labelledby="bazi-result-heading">
    <div className="bazi-section-heading">
      <div><h2 id="bazi-result-heading">{MODE_LABELS[result.query.mode]}结果</h2><p>立春换年，节令换月；跨节令的阳历月会拆成多个区间。</p></div>
      <span className="tag">{result.segments.length} 个区间</span>
    </div>
    {result.segments.length ? <ol className="bazi-segments">{result.segments.map(segment => <li key={`${segment.from}-${segment.to}`}>
      <div className="bazi-segment-labels">
        <strong data-guide-focus={highlight || undefined}>{segment.decade === '未交大运' ? segment.decade : <>大运 <GanZhiRun value={segment.decade} /></>}</strong>
        <span data-guide-focus={highlight || undefined}>流年 <GanZhiRun value={segment.year} /></span>
        <span>流月 <GanZhiRun value={segment.month} /></span>
      </div>
      <p><time dateTime={segment.from}>{formatTime(segment.from)}</time><span>至</span><time dateTime={segment.to}>{formatTime(segment.to)}</time><small>不含结束时刻</small></p>
      <SegmentDetails segment={segment} expanded={result.segments.length <= 2} />
    </li>)}</ol> : <Empty title="这个时间范围没有可展示的区间" />}
    <p className="field-note">时间均为 UTC+08:00，区间左闭右开。</p>
  </section>;
}

function BoardReading({ natal, baseId, mode, activeDecade, activeYear, activeMonth, stale, busy, result, onSelectDecade, onSelectYear, onSelectMonth }: {
  natal: BaziNatalResult;
  baseId: string;
  mode: BaziService['mode'];
  activeDecade: number;
  activeYear: number;
  activeMonth: string;
  stale: boolean;
  busy: boolean;
  result?: BaziViewResult;
  onSelectDecade: (index: number) => void;
  onSelectYear: (year: number) => void;
  onSelectMonth: (month: string) => void;
}) {
  const [step, setStep] = useState<ReadingStep | null>(null);
  const now = Date.now();
  const current = natal.decades.find(decade => Date.parse(decade.from) <= now && now < Date.parse(decade.to))?.index;
  return <BaziGlossary>
    <ReadingGuide baseId={baseId} onStep={setStep} />
    <NatalBoard natal={natal} step={step} />
    <LuckSection natal={natal} mode={mode} activeDecade={activeDecade} onSelect={onSelectDecade}
      current={current} highlight={step === 'luck'} comparison={natal.decades.length > 0
        ? <LuckComparison baseId={baseId} decades={natal.decades} current={current} activeYear={activeYear} stale={stale} />
        : null} />
    <LuckSubtimeline natal={natal} mode={mode} activeDecade={activeDecade} activeYear={activeYear} activeMonth={activeMonth}
      disabled={busy || stale} highlight={step === 'luck'} onSelectYear={onSelectYear} onSelectMonth={onSelectMonth} />
    {result ? <FortuneResult result={result} highlight={step === 'luck'} /> : mode !== 'natal'
      ? <p className="bazi-result-placeholder">选择时间后点击“查看运势”，计算结果会显示在这里。</p> : null}
  </BaziGlossary>;
}

function ExistingCharts({ charts }: { charts: ChartRecordSummary[] }) {
  const active = charts.filter(chart => !chart.archivedAt);
  return <aside className="people-book bazi-people-book">
    <div className="people-book-head"><h2>使用已有命盘</h2>{active.length ? <span className="tag">{active.length} 张</span> : null}</div>
    <p className="archive-hint">补排后仍共用同一人的资料与笔记。</p>
    <div className="bazi-chart-links">{active.map(chart => <ButtonLink variant="plain" className="bazi-chart-link" key={chart.id} to={`/charts/${chart.id}?system=bazi`}>
      <span className="avatar" aria-hidden="true">{chart.title.slice(0, 1)}</span>
      <span className="bazi-chart-link-copy"><strong>{chart.title}</strong><small>{chart.relation || '命盘'}</small></span>
      <span className={chart.systems?.includes('bazi') ? 'tag' : 'bazi-chart-link-action'}>{chart.systems?.includes('bazi') ? '打开八字' : '补排八字'}</span>
    </ButtonLink>)}</div>
    {!active.length ? <p className="bazi-chart-empty">还没有可使用的命盘。</p> : null}
    <div className="book-note"><ButtonLink variant="plain" to="/charts">管理全部命盘</ButtonLink></div>
  </aside>;
}

const BaziContent = observer(function BaziContent({ ziweiSetup = false, initialChart }: { ziweiSetup?: boolean; initialChart?: ChartRecord }) {
  const s = useService(BaziService), { id } = useParams(), [params, setParams] = useSearchParams(), navigate = useNavigate();
  const snapshot = params.get('snapshot') || undefined;
  useLayoutEffect(() => { void s.open(id, snapshot, initialChart); return () => s.cancel(); }, [s, id, snapshot, initialChart]);
  useEffect(() => { document.body.classList.toggle('focus-mode', s.focus); return () => document.body.classList.remove('focus-mode'); }, [s.focus]);

  if (s.loading) return <main className="bazi-page"><p className="loading" role="status">正在载入命盘…</p></main>;
  if (id && !s.chart) return <main className="bazi-page"><ErrorBanner error={s.error} /><Button variant="default" onClick={() => void s.open(id, snapshot)}>重新载入</Button></main>;

  const natal = s.natal, form = ziweiSetup || !s.base || s.editing;
  const reading = s.saved ?? s.base;
  const baseId = reading?.kind === 'view' ? reading.baseSnapshotId : reading?.id;
  const clear = () => { s.invalidate(); if (snapshot) setParams({ system: 'bazi' }); };
  const setMode = (mode: typeof s.mode) => { clear(); s.setMode(mode); };

  return <main className="bazi-page">
    <header className="section-head bazi-page-heading">
      <div>
        <h1>{s.chart?.title || '八字排盘'}</h1>
        <p className="chart-subtitle">{s.chart ? <><span>{s.chart.relation || '命盘'}</span><span>当前资料 {s.chart.date} {s.chart.birthProfile?.clock || s.chart.timeName}</span></> : '填写出生资料，保存一张命盘。已有紫微盘可直接补排八字。'}</p>
      </div>
      {s.chart ? <div className="actions"><Button variant="ghost" onClick={() => s.focus = !s.focus}>{s.focus ? '退出专注' : '专注看盘'}</Button><ButtonLink to="/charts">全部命盘</ButtonLink></div> : null}
    </header>
    {id ? <SystemTabs id={id} system={ziweiSetup ? 'ziwei' : 'bazi'} /> : null}
    <ErrorBanner error={s.error} />
    {s.notice ? <p className="success-banner" role="status">{s.notice}</p> : null}
    {s.stale ? <p className="bazi-warning" role="status">出生资料已更新。下面保留旧盘，请重排八字后再查询运势。</p> : null}

    {form ? <div className={id ? 'bazi-edit-layout' : 'personal-cast-layout bazi-cast-layout'}>
      <form className="personal-form bazi-cast-form" onSubmit={event => {
        event.preventDefault();
        if (ziweiSetup) void s.addZiwei().then(ok => { if (ok) window.location.assign(`/charts/${id}?system=ziwei`); });
        else void s.cast().then(chartId => { if (chartId) navigate(`/charts/${chartId}?system=bazi`, { replace: !!id }); });
      }}>
        <div className="form-topline"><h2>{ziweiSetup ? '为这张命盘排紫微' : s.chart ? '为这张命盘排八字' : '新建命盘'}</h2></div>
        <p className="source-line">{ziweiSetup ? '补排后会回到紫微斗数盘面。' : '出生资料保存在命盘上，两个体系可分别排盘。'}</p>
        <label className="field bazi-chart-name"><span>称呼</span><Input required maxLength={64} placeholder="姓名或盘名" autoComplete="off" value={s.title} onChange={event => s.title = event.target.value} /></label>
        <BirthFields value={s.birth} onChange={birth => s.setBirth(birth)} required compact bazi={!ziweiSetup} />
        {!ziweiSetup ? <>
          <div className="bazi-time-confirm">
            <label className="inline-check"><Checkbox checked={s.standardConfirmed} onChange={event => s.standardConfirmed = event.target.checked} />我填写的是 UTC+08:00 标准时间，已核对夏令时</label>
            <p>本版不作真太阳时修正。仅知时辰请先补充钟点，不要用时辰中点代替。</p>
          </div>
          <Disclosure className="bazi-rules" summary="排盘规则：立春换年，节令换月">
            <div className="form-grid">
              <label className="field"><span>晚子日柱</span><Select value={s.daySect} onValueChange={value => s.daySect = Number(value) as 1 | 2} options={[{ value: 1, label: '晚子日柱归次日' }, { value: 2, label: '晚子日柱归当日，时柱按次日' }]} /></label>
              <label className="field"><span>起运算法</span><Select value={s.yunSect} onValueChange={value => s.yunSect = Number(value) as 1 | 2} options={[{ value: 2, label: '按分钟差折算（精确至小时）' }, { value: 1, label: '按天数与时辰数折算' }]} /></label>
            </div>
          </Disclosure>
        </> : null}
        <div className="form-footer">
          <span className="field-note">保存后可随时修改资料，历史盘面仍会保留。</span>
          <div className="actions">
            {ziweiSetup ? <ButtonLink to={`/charts/${id}?system=bazi`}>返回八字</ButtonLink> : s.base ? <Button variant="default" onClick={() => s.editing = false}>取消</Button> : null}
            <Button type="submit" variant="primary" disabled={s.pending}>{s.pending ? '排盘中…' : '排盘并保存'}</Button>
          </div>
        </div>
      </form>
      {!id ? <ExistingCharts charts={s.charts} /> : null}
    </div> : null}

    {!form && natal && s.chart ? <>
      <div className="bazi-command-bar">
        <div className="actions">
          <CopyButton text={s.text} label="复制文字盘" disabled={s.pending} />
          <ButtonLink size="sm" to={`/prompts?system=bazi&chart=${s.chart.id}${s.saved ? '&baziSnapshot=' + s.saved.id : ''}`}>提示词</ButtonLink>
          <Button size="sm" variant="primary" disabled={!s.preview || s.pending} onClick={() => void s.saveView().then(saved => { if (saved) setParams({ system: 'bazi', snapshot: saved }); })}>存下这页</Button>
          {s.saved ? <span className="tag">正在阅读保存版本</span> : null}
        </div>
        <ActionMenu label="命盘管理" items={[
          { label: '改正资料／规则', onSelect: () => s.edit() },
          { label: '称呼与备注', onSelect: () => s.editingMeta = !s.editingMeta },
          { label: s.chart.archivedAt ? '恢复命盘' : '归档命盘', onSelect: () => void s.archive() },
          { label: '删除命盘', destructive: true, onSelect: () => void s.remove().then(ok => { if (ok) navigate('/charts'); }) },
        ]} />
      </div>

      {s.editingMeta ? <form className="inline-form bazi-metadata-form" onSubmit={event => { event.preventDefault(); void s.metadata(); }}>
        <div className="bazi-section-heading"><div><h2>称呼与备注</h2><p>这些资料在紫微与八字间共用。</p></div></div>
        <div className="form-grid">
          <label className="field"><span>称呼</span><Input required value={s.title} onChange={event => s.title = event.target.value} /></label>
          <label className="field"><span>关系</span><Input maxLength={32} value={s.relation} onChange={event => s.relation = event.target.value} /></label>
          <label className="field wide"><span>备注</span><Textarea value={s.remark} onChange={event => s.remark = event.target.value} /></label>
        </div>
        <div className="actions"><Button variant="default" onClick={() => s.editingMeta = false}>取消</Button><Button type="submit" variant="primary" disabled={s.pending}>保存资料</Button></div>
      </form> : null}

      <div className="chart-top-tabs bazi-reading-tabs" role="group" aria-label="八字阅读方式">{READING_TABS.map(([value, label]) => <Button key={value} data-value={value} className={s.tab === value ? 'active' : ''} aria-pressed={s.tab === value} onClick={() => s.tab = value}>{label}</Button>)}</div>

      {s.tab === 'board' || s.tab === 'text' ? <>
        <section className="bazi-workspace" aria-label="八字运势查询">
          <div className="bazi-workspace-main">
            <div className="chart-layer-tabs" role="group" aria-label="八字运势层级">{MODES.map(([value, label]) => <Button key={value} disabled={s.pending} aria-pressed={s.mode === value} className={s.mode === value ? 'active' : ''} onClick={() => setMode(value)}>{label}</Button>)}</div>
          {s.mode !== 'natal' ? <div className="bazi-query-controls">
            {s.mode === 'day' ? <label><span>阳历日期</span><DatePicker value={s.date} onValueChange={value => { clear(); s.date = value; }} /></label> : null}
            {s.mode === 'years' ? <label><span>立春流年</span><Input aria-label="八字流年年份" type="number" min={1901} max={2098} value={s.year} onChange={event => { clear(); s.year = Number(event.target.value); }} /></label> : null}
            {s.mode === 'months' ? <>
              <label><span>起始阳历月</span><MonthPicker value={s.start} onValueChange={value => { clear(); s.start = value; }} /></label>
              <label><span>连续月数</span><Select value={s.count} onValueChange={value => { clear(); s.count = Number(value); }} options={Array.from({ length: 12 }, (_, index) => ({ value: index + 1, label: `${index + 1} 个月` }))} /></label>
            </> : null}
            {s.mode === 'decade' ? <label className="bazi-decade-select"><span>大运</span><Select value={s.decade} onValueChange={value => { clear(); s.decade = Number(value); }} options={natal.decades.map(decade => ({ value: decade.index, label: <span className="bazi-decade-option"><GanZhiRun value={decade.ganZhi} /><span className="bazi-decade-option-date">{decade.from.slice(0, 10)} 起</span></span> }))} /></label> : null}
            <Button className="bazi-calculate" disabled={s.pending || s.stale} variant="primary" onClick={() => void s.calculate()}>{s.pending ? '计算中…' : '查看运势'}</Button>
          </div> : <p className="bazi-workspace-note">本命四柱、藏干与起运大运</p>}
          </div>
          <div className="flow-status" role="status" aria-live="polite" aria-atomic="true">
            <span className={`flow-status-indicator ${s.pending ? 'is-updating' : ''}`} aria-hidden="true" />
            <span>{s.pending ? '正在计算运势…' : s.stale ? '出生资料已更新，请重排八字后再查询。' : s.mode === 'natal' ? '立春换年 · 节令换月 · UTC+08:00' : '选择时间后点击“查看运势”。'}</span>
          </div>
        </section>

        {s.tab === 'text' ? <section className="text-sheet bazi-text-sheet"><div className="text-top"><div><h2>八字文字盘</h2><p>当前阅读层级：{MODES.find(([value]) => value === s.mode)?.[1]}</p></div><CopyButton text={s.text} disabled={s.pending} /></div><pre>{s.text}</pre></section> : baseId && <BoardReading
          key={baseId} natal={natal} baseId={baseId} mode={s.mode} activeDecade={s.decade} activeYear={s.year} activeMonth={s.start}
          stale={s.stale} busy={s.pending} result={s.result}
          onSelectDecade={index => { clear(); s.selectDecade(index); }}
          onSelectYear={year => { clear(); void s.selectYear(year); }}
          onSelectMonth={month => { clear(); void s.selectMonth(month); }} />}
        <Disclosure className="bazi-source" summary={<><span>本盘资料与规则</span><small>{formatTime(natal.birthTime)} · UTC+08:00</small></>}>
          <p>立春换年，节令换月；{natal.rules.daySect === 1 ? '晚子日柱归次日' : '晚子日柱归当日，时柱按次日'}；起运算法 {natal.rules.yunSect}；未作真太阳时修正。</p>
          <p>原始输入：{(s.saved ?? s.base)?.input.date} {(s.saved ?? s.base)?.input.clock}，按分钟记录、秒数按 00 计算。{s.saved ? '当前阅读保存版本，不随新排盘改变。' : ''}</p>
        </Disclosure>
      </> : null}

      {s.tab === 'views' ? <section className="bazi-saved-views" aria-labelledby="bazi-views-heading">
        <div className="bazi-section-heading"><div><h2 id="bazi-views-heading">已保存视图</h2><p>保存时的排盘资料与运势结果会一起保留。</p></div>{s.views.items.length ? <span className="tag">{s.views.items.length} 份</span> : null}</div>
        {s.views.items.length ? <div>{s.views.items.map(view => <article className="saved-view-row" key={view.id}>
          <div><strong>{MODE_LABELS[view.query.mode]}</strong><p>保存于 {view.createdAt.slice(0, 10)}</p></div>
          <Button variant="default" size="sm" onClick={() => { s.tab = 'board'; setParams({ system: 'bazi', snapshot: view.id }); }}>打开保存视图</Button>
        </article>)}</div> : !s.views.loading ? <Empty title="还没有保存的八字视图">计算大运、流年或流月后，点击“存下这页”。</Empty> : null}
        <Pagination count={s.views.items.length} loading={s.views.loading} hasMore={s.views.hasMore} error={s.views.error} onMore={() => void s.views.loadMore()} onRetry={() => s.views.reload()} />
      </section> : null}

      {s.tab === 'notes' ? <section className="bazi-notes">
        <div className="bazi-section-heading"><div><h2>命盘随手记</h2><p>普通随手记在紫微与八字间共用；保存盘面的笔记独立关联。</p></div></div>
        <Notes chartId={s.chart.id} />
        {s.saved?.kind === 'view' ? <section className="bazi-snapshot-notes"><h3>当前八字保存盘面的笔记</h3><Notes snapshotId={s.saved.id} /></section> : null}
      </section> : null}
    </> : null}
  </main>;
});

export const BaziPage = bindServices(BaziContent, [BaziService]);
