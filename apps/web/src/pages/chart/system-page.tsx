import { useLayoutEffect } from 'react';
import { bindServices, observer, Service, useService } from '@rabjs/react';
import { useParams, useSearchParams } from 'react-router';
import type { ChartRecord, SystemSnapshot } from '@dongxuan/dto';
import { getChart } from '@/api/charts';
import { api } from '@/api/client';
import { ErrorBanner } from '@/components/chrome';
import { Button } from '@/components/ui';
import { errorMessage } from '@/lib/format';
import { BaziPage } from '../bazi';
import { ChartPage } from './index';

class SystemPageService extends Service {
  system: 'ziwei' | 'bazi' = 'ziwei';
  missingZiwei = false;
  loading = true;
  error = '';
  version = 0;
  currentId = '';
  chart: ChartRecord | null = null;

  async open(id: string, system: string | null, snapshot: string | null) {
    const version = ++this.version;
    const cached = this.currentId === id && this.chart?.id === id ? this.chart : null;
    this.loading = !cached;
    this.error = '';
    try {
      const chart = cached ?? await getChart(id);
      if (version !== this.version) return;
      this.chart = chart;
      this.currentId = id;
      let selected = system;
      if (snapshot) {
        const saved = await api<SystemSnapshot>(`/api/v2/snapshots/${snapshot}`);
        if (saved.chartId !== id) throw Error('保存盘面不属于当前命盘');
        selected = saved.system ?? 'ziwei';
      }
      if (version !== this.version) return;
      this.system = selected === 'bazi' ? 'bazi' : selected === 'ziwei' ? 'ziwei' : chart.baseSnapshot ? 'ziwei' : 'bazi';
      this.missingZiwei = this.system === 'ziwei' && !chart.baseSnapshot;
    } catch (error) {
      if (version === this.version) this.error = errorMessage(error);
    } finally {
      if (version === this.version) this.loading = false;
    }
  }
}

const Content = observer(function Content() {
  const { id } = useParams(), [params] = useSearchParams(), service = useService(SystemPageService);
  const system = params.get('system'), snapshot = params.get('snapshot');
  useLayoutEffect(() => { if (id) void service.open(id, system, snapshot); return () => { service.version++; }; }, [service, id, system, snapshot]);
  if (service.loading) return <main><p role="status">正在载入命盘…</p></main>;
  if (service.error) return <main><ErrorBanner error={service.error} /><Button onClick={() => id && void service.open(id, system, snapshot)}>重试</Button></main>;
  const initialChart = service.chart ?? undefined;
  return service.system === 'bazi' || service.missingZiwei
    ? <BaziPage key={id + ':' + service.system} ziweiSetup={service.missingZiwei} initialChart={initialChart} />
    : <ChartPage key={id} initialChart={initialChart} />;
});

export const SystemChartPage = bindServices(Content, [SystemPageService]);
