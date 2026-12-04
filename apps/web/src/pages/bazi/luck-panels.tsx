import type { BaziNatalResult, BaziPillar, BaziRelation, BaziSegment } from '@dongxuan/dto';
import { Button, Disclosure } from '@/components/ui';
import type { BaziService } from './bazi.service';
import { ElementRun, GanZhi, GanZhiRun } from './ganzhi';

export function RelationList({ title, relations }: { title: string; relations: BaziRelation[] }) {
  return <section className="bazi-relations" aria-label={title}>
    <div className="bazi-relations-heading"><h3>{title}</h3><span className="tag">{relations.length} 项</span></div>
    {relations.length ? <ul>{relations.map((relation, index) => <li key={`${relation.label}-${index}`}>
      <span className={relation.complete ? 'tag' : 'tag muted'}>{relation.type}{relation.complete ? '' : ' · 半合'}</span>
      <p>{relation.members.map((member, memberIndex) => <span key={`${member.layer}-${member.pillar}-${member.value}-${memberIndex}`}>
        {memberIndex ? ' · ' : ''}
        {member.layer === 'natal' ? `本命${member.pillar}${member.position}` : `${{ decade: '大运', year: '流年', month: '流月' }[member.layer]}${member.position}`}
        <GanZhi char={member.value} />
      </span>)}</p>
    </li>)}</ul> : <p className="bazi-relations-empty">当前范围没有所列干支关系。</p>}
    <small>仅列结构事实；合不直接等于合化，关系本身不表示吉凶。</small>
  </section>;
}

function LuckPillarCard({ pillar, fallback }: { pillar: BaziPillar | null; fallback: string }) {
  if (!pillar) return <section className="bazi-luck-pillar empty"><span>大运</span><strong>{fallback}</strong></section>;
  return <section className={`bazi-luck-pillar ${pillar.name === '大运' ? 'decade' : pillar.name === '流年' ? 'year' : 'month'}`}>
    <div className="bazi-luck-pillar-title"><h4>{pillar.name}</h4><span>{pillar.shiShen}</span></div>
    <div className="bazi-luck-pillar-stems"><GanZhi char={pillar.gan} size="md" caption /><GanZhi char={pillar.zhi} size="md" caption /></div>
    <div className="bazi-luck-pillar-hidden">{pillar.hidden.map(item => <span key={item.gan}><GanZhi char={item.gan} /><small>{item.shiShen}</small></span>)}</div>
    <Disclosure summary="五行、纳音、长生与旬空" className="bazi-luck-pillar-details">
      <dl>
        <div><dt>五行</dt><dd><ElementRun text={pillar.wuXing} /></dd></div>
        <div><dt>纳音</dt><dd><ElementRun text={pillar.naYin} /></dd></div>
        <div><dt>十二长生</dt><dd>{pillar.diShi}</dd></div>
        <div><dt>旬空</dt><dd><GanZhiRun value={pillar.xunKong} /></dd></div>
      </dl>
    </Disclosure>
  </section>;
}

export function SegmentDetails({ segment, expanded = false }: { segment: BaziSegment; expanded?: boolean }) {
  // Saved v1 views predate structured luck pillars and remain readable.
  if (!segment.yearPillar || !segment.monthPillar) return <p className="bazi-legacy-segment">此历史视图保存于运限盘升级前，仅保留干支与区间。</p>;
  return <Disclosure className="bazi-segment-details" summary="完整运限盘与干支关系" open={expanded}>
    <div className="bazi-luck-pillars">
      <LuckPillarCard pillar={segment.decadePillar} fallback="未交大运" />
      <LuckPillarCard pillar={segment.yearPillar} fallback="" />
      <LuckPillarCard pillar={segment.monthPillar} fallback="" />
    </div>
    <RelationList title="运限与本命关系" relations={segment.relations ?? []} />
  </Disclosure>;
}

export function LuckSubtimeline({ natal, mode, activeDecade, activeYear, activeMonth, disabled, onSelectYear, onSelectMonth }: {
  natal: BaziNatalResult;
  mode: BaziService['mode'];
  activeDecade: number;
  activeYear: number;
  activeMonth: string;
  disabled: boolean;
  onSelectYear: (year: number) => void;
  onSelectMonth: (month: string) => void;
}) {
  if (mode === 'natal' || mode === 'day') return null;
  const decade = natal.decades.find(item => item.index === activeDecade);
  if (!decade) return null;
  const first = Number(decade.from.slice(0, 4)), last = Number(decade.to.slice(0, 4));
  const years = Array.from({ length: last - first + 1 }, (_, index) => first + index).filter(year => year >= 1901 && year <= 2098);
  return <section className="bazi-subtimeline" aria-label="大运流年流月联动">
    <div className="bazi-timeline-level">
      <div className="bazi-timeline-label"><span>第二步</span><h3><GanZhiRun value={decade.ganZhi} />大运内选择流年</h3><small>流年以立春为界，首尾年份可能只覆盖部分区间。</small></div>
      <div className="bazi-timeline-options">{years.map(year => <Button key={year} size="sm" disabled={disabled} className={(mode === 'years' || mode === 'months') && activeYear === year ? 'active' : ''} aria-pressed={(mode === 'years' || mode === 'months') && activeYear === year} onClick={() => onSelectYear(year)}>{year}</Button>)}</div>
    </div>
    {mode === 'years' || mode === 'months' ? <div className="bazi-timeline-level">
      <div className="bazi-timeline-label"><span>第三步</span><h3>{activeYear} 年内选择阳历月</h3><small>点击后立即计算；跨节令月份会拆成实际流月区间。</small></div>
      <div className="bazi-timeline-options months">{Array.from({ length: 12 }, (_, index) => {
        const month = `${activeYear}-${String(index + 1).padStart(2, '0')}`;
        return <Button key={month} size="sm" disabled={disabled} className={mode === 'months' && activeMonth === month ? 'active' : ''} aria-pressed={mode === 'months' && activeMonth === month} onClick={() => onSelectMonth(month)}>{index + 1}月</Button>;
      })}</div>
    </div> : null}
  </section>;
}
