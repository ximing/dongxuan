import type { BaziSnapshot } from '@dongxuan/dto';
import { withBaziDecadeDetails } from '../domain/bazi/index.js';
import { iso, type Row } from './store.js';

export function baziSnapshotRecord(r: Row): BaziSnapshot {
  const snapshot = { system: 'bazi', id: r.id, chartId: r.chart_id, kind: r.kind, baseSnapshotId: r.base_snapshot_id, input: r.input, rules: r.rules, engineMeta: r.engine_meta, schemaVersion: r.schema_version, query: r.query, result: r.result, text: r.text, provenance: r.provenance, createdAt: iso(r.created_at) } as BaziSnapshot;
  if (snapshot.kind === 'base') return { ...snapshot, result: withBaziDecadeDetails(snapshot.result) };
  return { ...snapshot, result: { ...snapshot.result, natal: withBaziDecadeDetails(snapshot.result.natal) } };
}
