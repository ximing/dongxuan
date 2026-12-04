import { z } from 'zod';
import type { EngineMeta, ChartSnapshot } from './v2.js';

export const baziInputSchema = z.object({
  system: z.literal('bazi'),
  title: z.string().trim().min(1).max(64),
  calendar: z.enum(['solar', 'lunar']),
  date: z.string().regex(/^\d{4}-\d{1,2}-\d{1,2}$/),
  gender: z.enum(['男', '女']),
  isLeapMonth: z.boolean().default(false),
  clock: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  timeStandard: z.literal('UTC+08:00'),
  daySect: z.union([z.literal(1), z.literal(2)]).default(1),
  yunSect: z.union([z.literal(1), z.literal(2)]).default(2),
});
export type BaziInput = z.infer<typeof baziInputSchema>;
export type BaziRules = { yearBoundary: 'lichun'; monthBoundary: 'jie'; timeStandard: 'UTC+08:00'; solarTime: false; precision: 'minute'; daySect: 1 | 2; yunSect: 1 | 2 };
export type BaziPillar = { name: string; ganZhi: string; gan: string; zhi: string; wuXing: string; shiShen: string; hidden: Array<{ gan: string; shiShen: string }>; naYin: string; diShi: string; xunKong: string };
export type BaziRelationLayer = 'natal' | 'decade' | 'year' | 'month';
export type BaziRelationMember = { layer: BaziRelationLayer; pillar: string; position: '天干' | '地支'; value: string };
export type BaziRelation = {
  type: '天干五合' | '天干相冲' | '地支六合' | '地支六冲' | '地支三合' | '地支三会' | '地支相刑' | '地支相害' | '地支相破';
  members: BaziRelationMember[];
  label: string;
  complete: boolean;
};
export type BaziDecade = {
  index: number; ganZhi: string; from: string; to: string;
  // Older snapshots may only have the original interval and ganZhi.
  pillar?: BaziPillar;
  relations?: BaziRelation[];
};
export type BaziYear = { year: number; from: string; to: string; pillar: BaziPillar; relations: BaziRelation[] };
export type BaziNatalResult = {
  system: 'bazi'; birthSolarDate: string; birthTime: string; lunarDate: string; timeIndex: number;
  pillars: BaziPillar[]; dayMaster: string; relations: BaziRelation[]; rules: BaziRules; engineMeta: EngineMeta;
  yun: { forward: boolean; years: number; months: number; days: number; hours: number; start: string; term: string; termTime: string };
  decades: BaziDecade[]; text: string;
};
export const baziYearSchema = z.number().int().min(1901).max(2098);
export const baziQuerySchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('day'), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }),
  z.object({ mode: z.literal('years'), years: z.array(baziYearSchema).min(1).max(12) }),
  z.object({ mode: z.literal('months'), startMonth: z.string().regex(/^\d{4}-\d{2}$/), count: z.number().int().min(1).max(12) }),
  z.object({ mode: z.literal('decade'), index: z.number().int().min(1).max(12) }),
]);
export type BaziQuery = z.infer<typeof baziQuerySchema>;
export type BaziSegment = {
  from: string; to: string; year: string; month: string; decade: string; decadeIndex: number | null;
  yearPillar: BaziPillar; monthPillar: BaziPillar; decadePillar: BaziPillar | null;
  relations: BaziRelation[];
};
export type BaziViewResult = { system: 'bazi'; query: BaziQuery; natal: BaziNatalResult; segments: BaziSegment[]; text: string; engineMeta: EngineMeta };
type SnapshotCommon = Omit<ChartSnapshot, 'system' | 'input' | 'rules' | 'result' | 'query' | 'kind' | 'baseSnapshotId'>;
export type BaziBaseSnapshot = SnapshotCommon & { system: 'bazi'; kind: 'base'; baseSnapshotId: null; input: BaziInput; rules: BaziRules; query: null; result: BaziNatalResult };
export type BaziViewSnapshot = SnapshotCommon & { system: 'bazi'; kind: 'view'; baseSnapshotId: string; input: BaziInput; rules: BaziRules; query: BaziQuery; result: BaziViewResult };
export type BaziSnapshot = BaziBaseSnapshot | BaziViewSnapshot;
export type SystemSnapshot = ChartSnapshot | BaziSnapshot;
export type BaziPreview = { previewToken: string; result: BaziViewResult; text: string; fingerprint: string; expiresAt: string };
