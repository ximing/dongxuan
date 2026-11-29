import { SystemTabs } from './system-tabs';
import { bindServices, observer, useService } from '@rabjs/react';
import { useEffect, useLayoutEffect } from 'react';
import { useParams, useSearchParams } from 'react-router';
import type { ChartRecord } from '@dongxuan/dto';
import { BirthFields } from '@/components/birth-fields';
import { CopyButton, Empty, ErrorBanner } from '@/components/chrome';
import { Notes } from '@/components/notes';
import { Pagination } from '@/components/pagination';
import { ActionMenu, Button, ButtonLink, DatePicker, Input, MonthPicker, Select, Textarea } from '@/components/ui';
import { Board } from './board';
import { ChartService, type ChartLevel } from './chart.service';

const LEVELS: ReadonlyArray<readonly [ChartLevel, string]> = [
  ['natal', '本命'],
  ['decadal', '大限'],
  ['yearly', '流年'],
  ['monthly', '流月'],
  ['daily', '流日'],
];

const TABS = [
  ['board', '宫位盘'],
  ['text', '文字盘'],
  ['months', '月份区间'],
  ['views', '已保存视图'],
  ['notes', '随手记'],
] as const;

const ChartContent = observer(function ChartContent({ initialChart }: { initialChart?: ChartRecord }) {
  const service = useService(ChartService);
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const chart = service.chart;
  const base = service.base;
  const result = service.viewResult;
  const options = service.flowOptions;

  useLayoutEffect(() => {
    if (!id) return;
    void service.open(id, initialChart);
    return () => service.cancelOpen();
  }, [service, id, initialChart]);

  useEffect(() => {
    void service.loadSaved(id, params.get('snapshot'));
    return () => service.cancelSaved();
  }, [service, id, params]);

  useEffect(() => {
    document.body.classList.toggle('focus-mode', service.focus);
    return () => document.body.classList.remove('focus-mode');
  }, [service, service.focus]);

  function clearSnapshot() {
    if (params.has('snapshot')) setParams({});
  }

  function invalidate() {
    service.invalidate(true);
    clearSnapshot();
  }

  async function saveCurrent() {
    const view = await service.saveView();
    if (view) setParams({ snapshot: view.id });
  }

  if (!chart || !base) {
    return <main className="chart-page">
      <ErrorBanner error={service.error} />
      <p className="loading">{chart && !base ? '旧盘尚未完成迁移，请联系管理员修复。' : service.error ? '命盘没有打开' : '正在读取命盘…'}</p>
      <ButtonLink to="/charts">返回命盘列表</ButtonLink>
    </main>;
  }

  const viewStatus = (
    <div className="flow-status" role="status" aria-live="polite" aria-atomic="true">
      <span className={`flow-status-indicator ${service.viewUpdating ? 'is-updating' : ''}`} aria-hidden="true" />
      <span>{service.viewUpdating ? (service.staleView ? '正在更新，暂时显示上次结果…' : '正在更新盘面…') : service.savingView ? '正在保存当前视图…' : service.staleView ? '当前为上次结果，请更新盘面后再复制或保存。' : service.message || (service.tab === 'board' || service.tab === 'text' ? service.selectionNote : service.tab === 'months' ? '按实际流月拆段，跨阳历月保留重复引用。' : '')}</span>
    </div>
  );

  return (
    <main className="chart-page" aria-busy={service.viewUpdating}>
      <header className="section-head chart-heading">
        <div>
          <div className="chart-title-line"><h1>{chart.title}</h1>{chart.archivedAt ? <span className="tag">已归档</span> : null}</div>
          <p className="chart-subtitle"><span>{chart.relation || '命盘'}</span><span>{chart.gender}</span><span>当前资料 {chart.date} {chart.timeName}</span></p>
        </div>
        <div className="actions">
          <Button variant="ghost" onClick={() => service.toggleFocus()}>{service.focus ? '退出专注' : '专注看盘'}</Button>
          <ButtonLink to="/charts">全部命盘</ButtonLink>
        </div>
      </header>
      <SystemTabs id={chart.id} system="ziwei" />
      <ErrorBanner error={service.error} />
      {chart.staleSystems?.includes('ziwei') ? <p className="chart-warning" role="status">出生资料已更新；当前保留旧紫微盘，请重排后再查询运限。</p> : null}

      <div className="chart-command-bar">
        <div className="actions">
          <CopyButton text={service.text} label="复制文字盘" disabled={service.viewActionsDisabled} />
          <ButtonLink variant="default" size="sm" aria-disabled={service.viewActionsDisabled} onClick={event => { if (service.viewActionsDisabled) event.preventDefault(); }} to={`/prompts?chart=${chart.id}&date=${service.date}&start=${service.start}&count=${service.count}${service.saved ? `&snapshot=${service.saved.id}` : ''}`}>提示词</ButtonLink>
          <Button variant="primary" size="sm" disabled={!service.preview || service.viewActionsDisabled} onClick={() => void saveCurrent()}>存下这页</Button>
          {service.saved ? <span className="tag">正在阅读保存版本</span> : null}
        </div>
        <ActionMenu label="命盘管理" items={[
          { label: '修改称呼与备注', onSelect: () => service.setMenuMode('rename') },
          { label: '改正出生资料', onSelect: () => service.setMenuMode('birth') },
          { label: chart.archivedAt ? '恢复命盘' : '归档命盘', onSelect: () => void service.patch({ archived: !chart.archivedAt }) },
        ]} />
      </div>

      {service.menuMode === 'rename' ? (
        <form className="inline-form chart-edit-form" onSubmit={(event) => { event.preventDefault(); void service.patch({ title: service.newTitle, relation: service.newRelation.trim() || null, remark: service.newRemark.trim() || null }); }}>
          <div className="chart-section-heading"><div><h2>称呼与备注</h2><p>这些资料在紫微与八字间共用。</p></div></div>
          <div className="form-grid">
            <label className="field"><span>称呼</span><Input autoFocus required maxLength={64} value={service.newTitle} onChange={(event) => service.setNewTitle(event.target.value)} /></label>
            <label className="field"><span>关系</span><Input maxLength={32} value={service.newRelation} onChange={(event) => service.setNewRelation(event.target.value)} placeholder="自己、家人、朋友" /></label>
            <label className="field wide"><span>备注</span><Textarea maxLength={10000} value={service.newRemark} onChange={(event) => service.setNewRemark(event.target.value)} placeholder="只留在这张盘上，不进入提示词。" /></label>
          </div>
          <div className="actions"><Button variant="default" onClick={() => service.setMenuMode('')}>取消</Button><Button type="submit" variant="primary">保存资料</Button></div>
        </form>
      ) : null}
      {service.menuMode === 'birth' ? (
        <form className="inline-form chart-edit-form" onSubmit={(event) => { event.preventDefault(); void service.reviseBirth().then((ok) => { if (ok) setParams({}); }); }}>
          <div className="chart-section-heading"><div><h2>改正出生资料</h2><p>重排紫微，保留旧盘、运限及笔记；出生资料改变时八字会标记需重排。</p></div></div>
          <BirthFields value={service.birthDraft} onChange={(value) => service.setBirthDraft(value)} required />
          <div className="actions"><Button variant="default" onClick={() => service.setMenuMode('')}>取消</Button><Button type="submit" variant="primary" disabled={service.pending}>{service.pending ? '重算中…' : '重算这张盘'}</Button></div>
        </form>
      ) : null}

      <div className="chart-top-tabs" role="group" aria-label="紫微阅读方式">
        {TABS.map(([value, label]) => <Button key={value} data-value={value} className={service.tab === value ? 'active' : ''} aria-pressed={service.tab === value} onClick={() => service.setTab(value)}>{label}</Button>)}
      </div>

      {service.tab === 'board' || service.tab === 'text' ? (
        <>
          <section className="chart-workspace-toolbar" aria-label="运限选择">
            <div className="chart-tools">
              <div className="chart-layer-tabs" role="group" aria-label="盘面层级">
                {LEVELS.map(([value, label]) => <Button key={value} className={service.level === value ? 'active' : ''} aria-pressed={service.level === value} disabled={service.savingView} onClick={() => { clearSnapshot(); service.setLevel(value); }}>{label}</Button>)}
              </div>
              {service.level !== 'natal' && options ? (
                <div className="layer-controls flow-controls">
                  {service.level === 'decadal' ? (
                    <label className="decade-control"><span className="flow-control-label">大限区间</span>
                      <Select aria-label="大限区间" disabled={service.savingView} value={service.selectedStartAge == null ? 'childhood' : service.selectedStartAge} onValueChange={(value) => { clearSnapshot(); void service.selectDecade(value); }} options={[
                        ...(service.childhoodDate || (options.currentAge >= 1 && options.currentAge < options.decades[0].startAge) ? [{ value: 'childhood', label: service.childhoodDate ? `童限 · ${service.childhoodDate}` : `当前童限 · ${options.currentAge} 虚岁` }] : []),
                        ...options.decades.map(period => ({ value: period.startAge, label: `${period.range[0]}–${period.range[1]} 虚岁 · ${period.fromYear}–${period.toYear}${period.startAge === options.currentStartAge ? '（当前）' : ''}` })),
                      ]} />
                    </label>
                  ) : service.level === 'daily' ? (
                    <label><span className="flow-control-label">阳历日期</span><DatePicker aria-label="流日日期" required disabled={service.savingView} value={service.date} min={options.minDate} max={options.maxDate} onValueChange={(value) => { clearSnapshot(); void service.selectDate(value); }} /></label>
                  ) : (
                    <>
                      <label className="year-control"><span className="flow-control-label">农历年</span><Select aria-label="流年年份" disabled={service.savingView} value={options.year} onValueChange={(value) => { clearSnapshot(); void service.selectYear(value); }} options={options.years.map(year => ({ value: year, label: `${year} 年` }))} /></label>
                      {service.level === 'monthly' ? <label className="month-control"><span className="flow-control-label">流月</span><Select aria-label="流月月份" disabled={service.periodsLoading || service.savingView} value={service.selectedMonth?.id ?? ''} onValueChange={(value) => { clearSnapshot(); void service.selectMonth(value); }} options={options.months.map(month => ({ value: month.id, label: month.label }))} /></label> : null}
                    </>
                  )}
                  <Button variant="default" size="sm" className="flow-refresh" aria-label="更新盘面" title="更新盘面" disabled={service.pending || service.periodsLoading} onClick={() => void service.calculateCurrent()}><svg className="flow-refresh-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5"/><path d="M6 7a7 7 0 0 1 11.6-1.6L20 8M4 16l2.4 2.6A7 7 0 0 0 18 17"/></svg></Button>
                </div>
              ) : <div className="flow-controls flow-controls-empty"><span className="rule-label">{service.level === 'natal' ? '本命十二宫' : '正在读取可选范围…'}</span></div>}
            </div>
            {viewStatus}
          </section>
          {service.periodsError ? <p className="view-query-note" role="alert">{service.periodsError} <Button size="sm" onClick={() => void service.loadFlowOptions().then(() => service.calculateCurrent())}>重试</Button></p> : null}

          {service.tab === 'board' ? (
            <div className="chart-layout">
              <div className="chart-board-column"><Board chart={base.result} layer={service.flowLayer} title={chart.title} /></div>
              <aside className="chart-side">
                <section className="panel chart-data-panel">
                  <h2>排盘资料</h2>
                  <dl className="detail-list">
                    <div><dt>库内四柱</dt><dd className="chart-pillars">{base.result.chineseDate}</dd></div>
                    <div><dt>节气四柱<small>时辰取样</small></dt><dd className="chart-pillars">{base.result.solarPillars}</dd></div>
                    <div><dt>命主 / 身主</dt><dd>{base.result.soul} / {base.result.body}</dd></div>
                    <div><dt>来源</dt><dd>{base.provenance}</dd></div>
                  </dl>
                </section>
                {service.layers.length ? <section className="panel chart-flow-panel">
                  <h2>运限叠盘</h2>
                  <p className="chart-side-subtitle">{service.flowHeading}</p>
                  {service.layers.map((layer) => <div className="flow-context" key={layer.name}>
                    <div><strong>{layer.name}</strong><span>{layer.heavenlyStem}{layer.earthlyBranch}</span></div>
                    <p>{layer.mutagen.map((star, index) => `${star}化${['禄', '权', '科', '忌'][index]}`).join('、')}</p>
                  </div>)}
                </section> : null}
                {chart.remark ? <section className="panel chart-remark-panel"><h2>备注</h2><p>{chart.remark}</p></section> : null}
                <div className="snapshot-source">
                  <span>iztro {base.engineMeta.engineVersion}</span>
                  <p>{base.result.pillarPrecision}</p>
                  <p>紫微附带四柱按原有历法及取样口径展示；正式八字请切换至八字页签。</p>
                </div>
              </aside>
            </div>
          ) : (
            <section className="text-sheet chart-text-sheet">
              <div className="text-top"><div><h2>紫微文字盘</h2><p>{result?.decadal ? service.flowHeading : result ? '定位日期完整叠盘' : '本命十二宫'}</p></div><CopyButton text={service.text} disabled={service.viewActionsDisabled} /></div>
              <pre>{service.text}</pre>
            </section>
          )}
        </>
      ) : null}

      {service.tab === 'months' ? (
        <>
          <section className="chart-month-query">
            <div className="chart-section-heading"><div><h2>月份区间</h2><p>查询连续阳历月，保留跨月、春节与大限变化。</p></div></div>
            <div className="layer-controls">
              <label><span>起始阳历月</span><MonthPicker value={service.start} onValueChange={(value) => { service.setStart(value); invalidate(); }} /></label>
              <label><span>连续月数</span><Select value={service.count} onValueChange={(value) => { service.setCount(Number(value)); invalidate(); }} options={Array.from({ length: 12 }, (_, index) => ({ value: index + 1, label: `${index + 1} 个月` }))} /></label>
              <Button variant="primary" disabled={service.pending} onClick={() => void service.calculate({ mode: 'months', startMonth: service.start, count: service.count })}>查看月份区间</Button>
            </div>
            {viewStatus}
          </section>
          {result?.query.mode === 'months' ? <div className="chart-month-result">
            <div className="periods-strip">
              {result.segments.map((segment) => <Button key={segment.id} aria-pressed={(service.segmentId || result.segments[0]?.viewId) === segment.viewId} className={`period-segment ${(service.segmentId || result.segments[0]?.viewId) === segment.viewId ? 'active' : ''}`} onClick={() => service.setSegment(segment.viewId)}>
                <span className="date">{segment.from} 至 {segment.to}</span>
                <strong>{segment.lunarLabel}</strong>
                <small>{segment.nominalAge} 虚岁{segment.repeated ? ' · 引用同一流月' : ''}</small>
              </Button>)}
            </div>
            <Board chart={base.result} layer={service.activeDay?.monthly} title={chart.title} />
            <section className="text-sheet section-space"><div className="section-head"><h2>完整月份文字盘</h2><CopyButton text={service.text} disabled={service.viewActionsDisabled} /></div><pre>{service.text}</pre></section>
          </div> : null}
        </>
      ) : null}

      {service.tab === 'views' ? <section className="chart-collection-panel">
        <div className="chart-section-heading"><div><h2>已保存视图</h2><p>保存时的出生资料与运限结果会一起保留。</p></div>{service.views.items.length ? <span className="tag">{service.views.items.length} 份</span> : null}</div>
        {service.views.items.length ? <div>{service.views.items.map((view) => <article className="saved-view-row" key={view.id}>
          <div><strong>{service.viewLabel(view)}</strong><p>保存于 {new Date(view.createdAt).toLocaleString('zh-CN')}</p></div>
          <Button variant="default" size="sm" onClick={() => setParams({ snapshot: view.id })}>打开保存视图</Button>
        </article>)}</div> : null}
        <Pagination loading={service.views.loading} hasMore={service.views.hasMore} error={service.views.error} count={service.views.items.length} onMore={() => void service.views.loadMore()} onRetry={() => service.views.reload()} />
        {service.views.loaded && !service.views.error && !service.views.items.length ? <Empty title="还没有保存的紫微视图">查看运限后，点击“存下这页”保留准确盘面。</Empty> : null}
      </section> : null}

      {service.tab === 'notes' ? <section className="chart-collection-panel">
        <div className="chart-section-heading"><div><h2>命盘随手记</h2><p>{service.saved ? '当前笔记关联这份保存视图。' : '当前笔记关联整张命盘。'}</p></div></div>
        {service.preview && !service.saved ? <p className="chart-notes-note">当前运限尚未保存；要记在这份运限上，请先存下这页。</p> : null}
        {service.saved ? <Notes snapshotId={service.saved.id} /> : <Notes chartId={chart.id} />}
      </section> : null}
    </main>
  );
});

export const ChartPage = bindServices(ChartContent, [ChartService]);
