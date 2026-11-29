import type { ChartRecordSummary } from '@dongxuan/dto';
import { Link } from 'react-router';
import { ButtonLink } from '@/components/ui';
import { displayDate } from '@/lib/format';

export function ChartList({ charts }: { charts: ChartRecordSummary[] }) {
  return (
    <div className="chart-book-list">
      {charts.map((chart) => (
        <article className="personal-chart-card" key={chart.id}>
          <span className="chart-card-mark">{chart.systems?.includes('ziwei') ? '紫微' : chart.system === 'bazi' ? '八字' : '紫微'}</span>
          <div className="grow">
            <h3><Link to={`/charts/${chart.id}`}>{chart.title}</Link></h3>
            <div className="actions">{(['ziwei','bazi'] as const).map(system=><ButtonLink key={system} size="sm" variant="ghost" to={`/charts/${chart.id}?system=${system}`}>{system==='ziwei'?'紫微':'八字'} · {chart.staleSystems?.includes(system)?'资料已更新':(chart.systems ?? [chart.system]).includes(system)?'已排':'未排'}</ButtonLink>)}</div>
            <p>{chart.gender} · {chart.date} · {chart.timeName}</p>
            <small>{chart.relation ? `${chart.relation} · ` : ''}{chart.migrationStatus === 'failed' ? '旧盘待修复' : chart.fiveElementsClass}{chart.archivedAt ? ' · 已归档' : ''} · {displayDate(chart.createdAt)}</small>
          </div>
          <ButtonLink variant="default" size="sm" to={`/charts/${chart.id}`}>打开</ButtonLink>
        </article>
      ))}
    </div>
  );
}
