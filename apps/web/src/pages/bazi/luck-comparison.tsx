import { useEffect, useRef, useState, type ReactNode } from 'react';
import { baziYearSchema, type BaziDecade, type BaziPillar, type BaziRelation, type BaziYear } from '@dongxuan/dto';
import { api } from '@/api/client';
import { Button, Disclosure, Input, Select } from '@/components/ui';
import { errorMessage } from '@/lib/format';
import { GanZhi, GanZhiRun } from './ganzhi';
import { RelationTerm, TenGod } from './learning-panels';
import { relationMemberLabel, sameRelationSources } from './learning';

const YEAR = 'year';

type Period = {
  title: string;
  ganZhi: string;
  from: string;
  to: string;
  pillar?: BaziPillar;
  relations?: BaziRelation[];
  isYear?: boolean;
};

function decadePeriod(decade: BaziDecade): Period {
  return { ...decade, title: `第 ${decade.index} 步大运` };
}

function yearPeriod(year: BaziYear): Period {
  return { ...year, title: `${year.year} 立春流年`, ganZhi: year.pillar.ganZhi, isYear: true };
}

function Times({ period }: { period: Period }) {
  const label = period.isYear ? '立春' : '交运';
  return <dl className="bazi-compare-times">
    <div><dt>{label}开始</dt><dd><time dateTime={period.from}>{period.from.slice(0, 10)} <wbr />{period.from.slice(11, 19)}</time></dd></div>
    <div><dt>{period.isYear ? '次年立春' : '本运结束'}</dt><dd><time dateTime={period.to}>{period.to.slice(0, 10)} <wbr />{period.to.slice(11, 19)}</time></dd></div>
  </dl>;
}

function RelationSources({ relations }: { relations?: BaziRelation[] }) {
  if (!relations) return <span className="field-note">历史快照未提供</span>;
  if (!relations.length) return <span className="field-note">此段无所列关系</span>;
  return <ul className="bazi-compare-relations">{relations.map((relation, index) => <li key={`${relation.label}-${index}`}>
    <RelationTerm relation={relation} />
    <small>{relation.members.map(relationMemberLabel).join('、')}</small>
  </li>)}</ul>;
}

function ComparisonRow({ label, left, right, changed }: { label: string; left: ReactNode; right: ReactNode; changed?: boolean }) {
  return <tr data-changed={changed || undefined}>
    <th scope="row">{label}{changed && <small>有差异</small>}</th><td>{left}</td><td>{right}</td>
  </tr>;
}

function ComparisonTable({ left, right }: { left: Period; right?: Period }) {
  const periods = [left, right];
  const hidden = (period?: Period) => period?.pillar?.hidden.map(item => `${item.gan}${item.shiShen}`).join('、');
  const [leftGod, rightGod] = periods.map(period => period?.pillar?.shiShen);
  const [leftHidden, rightHidden] = periods.map(hidden);
  const missing = <span className="field-note">历史快照未提供</span>;
  const gods = periods.map(period => period?.pillar ? <TenGod term={period.pillar.shiShen} place={`${period.title}天干${period.pillar.gan}`} /> : period && missing);
  const hiddenLists = periods.map(period => period?.pillar ? <ul className="bazi-compare-hidden">{period.pillar.hidden.map(item =>
    <li key={item.gan}><GanZhi char={item.gan} /> <TenGod term={item.shiShen} place={`${period.title}地支${period.pillar?.zhi}藏干${item.gan}`} /></li>
  )}</ul> : period && missing);
  return <table className="bazi-compare-table">
    <caption className="field-note">UTC+08:00，区间左闭右开。十神以本命日主为参照，关系按各段与本命列出。</caption>
    <thead><tr><td /><th scope="col">{left.title}</th><th scope="col">{right?.title ?? '待选流年'}</th></tr></thead>
    <tbody>
      <ComparisonRow label="干支" left={<strong className="bazi-compare-ganzhi"><GanZhiRun value={left.ganZhi} size="md" /></strong>}
        right={right && <strong className="bazi-compare-ganzhi"><GanZhiRun value={right.ganZhi} size="md" /></strong>} changed={Boolean(right && left.ganZhi !== right.ganZhi)} />
      <ComparisonRow label="天干十神" left={gods[0]} right={gods[1]} changed={Boolean(leftGod && rightGod && leftGod !== rightGod)} />
      <ComparisonRow label="藏干十神" left={hiddenLists[0]} right={hiddenLists[1]} changed={Boolean(leftHidden && rightHidden && leftHidden !== rightHidden)} />
      <ComparisonRow label="起止时间" left={<Times period={left} />} right={right && <Times period={right} />} />
      <ComparisonRow label="与本命的关系" left={<RelationSources relations={left.relations} />}
        right={right && <RelationSources relations={right.relations} />}
        changed={Boolean(left.relations && right?.relations && !sameRelationSources(left.relations, right.relations))} />
    </tbody>
  </table>;
}

export function LuckComparison({ baseId, decades, current, activeYear, stale }: {
  baseId: string;
  decades: BaziDecade[];
  current: number | undefined;
  activeYear: number;
  stale: boolean;
}) {
  // Mount once per base snapshot, so selections cannot carry over to a different natal chart.
  const [leftIndex, setLeftIndex] = useState(String(current ?? decades[0].index));
  const left = decades.find(decade => String(decade.index) === leftIndex) ?? decades[0];
  const adjacent = decades.find(decade => decade.index === left.index + 1) ?? decades.find(decade => decade.index === left.index - 1);
  const [rightSelection, setRightSelection] = useState(String(adjacent?.index ?? YEAR));
  const right = rightSelection === YEAR ? undefined : decades.find(decade => String(decade.index) === rightSelection);
  const [yearInput, setYearInput] = useState(String(activeYear));
  const [year, setYear] = useState<BaziYear>();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const showYear = rightSelection === YEAR && !stale;
  const options = decades.map(decade => ({ value: String(decade.index), label: `${decade.ganZhi}${decade.index === current ? '（当前）' : '大运'}` }));

  async function loadYear() {
    const parsed = baziYearSchema.safeParse(Number(yearInput));
    if (!parsed.success) { setError('请输入 1901 至 2098 的立春流年。'); return; }
    request.current?.abort();
    const next = new AbortController();
    request.current = next;
    setPending(true);
    setError('');
    setYear(undefined);
    try {
      const result = await api<BaziYear>(`/api/v2/snapshots/${baseId}/bazi/years/${parsed.data}`, { signal: next.signal });
      if (!next.signal.aborted) setYear(result);
    } catch (cause) {
      if (!next.signal.aborted) setError(errorMessage(cause));
    } finally {
      if (!next.signal.aborted) setPending(false);
    }
  }

  return <Disclosure className="bazi-comparison" summary="大运与流年对照">
    <div className="bazi-compare-controls">
      <label className="field"><span>左侧大运</span>
        <Select value={leftIndex} options={options} onValueChange={value => {
          if (value === rightSelection) setRightSelection(leftIndex);
          setLeftIndex(value);
        }} />
      </label>
      <label className="field"><span>右侧对照</span>
        <Select value={rightSelection} options={[
          ...options.map(option => ({ ...option, disabled: option.value === leftIndex })),
          { value: YEAR, label: '选立春流年', disabled: stale },
        ]} onValueChange={value => {
          request.current?.abort();
          setPending(false);
          setError('');
          if (value === YEAR && !year) setYearInput(String(activeYear));
          setRightSelection(value);
        }} />
      </label>
    </div>
    {showYear && <form className="bazi-compare-year" onSubmit={event => { event.preventDefault(); void loadYear(); }}>
      <label className="field"><span>立春流年</span><Input type="number" min={1901} max={2098} required value={yearInput}
        onChange={event => { setYear(undefined); setError(''); setYearInput(event.target.value); }} disabled={pending} /></label>
      <Button type="submit" variant="primary" size="sm" disabled={pending}>{pending ? '正在读取…' : '对照流年'}</Button>
    </form>}
    {showYear && error && <p className="bazi-warning" role="alert">{error}</p>}
    <ComparisonTable left={decadePeriod(left)} right={right ? decadePeriod(right) : showYear && year ? yearPeriod(year) : undefined} />
  </Disclosure>;
}
