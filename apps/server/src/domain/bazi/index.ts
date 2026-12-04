import { createHash } from 'node:crypto';
import { Solar, Lunar } from 'lunar-typescript';
import { baziInputSchema, baziQuerySchema, baziYearSchema, type BaziDecade, type BaziInput, type BaziNatalResult, type BaziPillar, type BaziQuery, type BaziViewResult, type BaziSegment, type BaziYear, type EngineMeta, type SystemCapability } from '@dongxuan/dto';
import { AppError } from '../../errors.js';
import { createLuckPillar } from './pillars.js';
import { createBaziRelations } from './relations.js';

export const BAZI_ENGINE = { engine: 'lunar-typescript', engineVersion: '1.8.7', calendarVersion: 'lunar-typescript@1.8.7', adapterVersion: 'bazi-v2', textVersion: 'bazi-text-v2', referenceSha256: createHash('sha256').update('bazi-v2:utc8:minute:sect:jie:decade-calendar-years-clamp:luck-pillars:relations').digest('hex') };
export function matchesBaziEngine(engineMeta: EngineMeta) {
  return Object.entries(BAZI_ENGINE).every(([key, value]) => engineMeta[key as keyof typeof BAZI_ENGINE] === value);
}
export const BAZI_CAPABILITY: SystemCapability = { id: 'bazi', name: '八字', status: 'available', calculation: true, birthDateRange: { from: '1901-01-01', to: '2099-12-31' }, targetDateRange: { from: '1901-01-01', to: '2099-12-31' } };
const fail = (message: string): never => { throw AppError.of(400, 'VALIDATION', message); };
const pad = (n: number) => String(n).padStart(2, '0');
const stamp = (s: Solar) => s.toYmdHms().replace(' ', 'T') + '+08:00';
const ms = (s: string) => Date.parse(s);
const MIN = ms('1901-01-01T00:00:00+08:00'), MAX = ms('2100-01-01T00:00:00+08:00');
export function solarAt(time: number): Solar {
  const d = new Date(time + 8 * 3600000);
  return Solar.fromYmdHms(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds());
}
export function validSolarDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  if (!Number.isInteger(y) || y < 1901 || y > 2099 || !Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(d) || d < 1 || d > new Date(Date.UTC(y, m, 0)).getUTCDate()) fail('日期不存在或超出 1901—2099 年范围');
  return `${y}-${pad(m)}-${pad(d)}`;
}
function normalized(input: BaziInput): Solar {
  const [y, m, d] = input.date.split('-').map(Number), [h, minute] = input.clock.split(':').map(Number);
  if (input.calendar === 'solar') {
    if (input.isLeapMonth) fail('阳历不能标记农历闰月');
    validSolarDate(input.date);
    return Solar.fromYmdHms(y, m, d, h, minute, 0);
  }
  try {
    if (y < 1900 || y > 2099 || m < 1 || m > 12 || d < 1 || d > 30) fail('农历日期不正确');
    const lunar = Lunar.fromYmdHms(y, input.isLeapMonth ? -m : m, d, h, minute, 0);
    const solar = lunar.getSolar(), back = solar.getLunar();
    if (back.getYear() !== y || back.getMonth() !== (input.isLeapMonth ? -m : m) || back.getDay() !== d) fail('该农历日期或闰月不存在');
    validSolarDate(solar.toYmd());
    return solar;
  } catch { return fail('该农历日期或闰月不存在，或超出支持范围'); }
}
export function createBaziNatal(raw: BaziInput): BaziNatalResult {
  const input = baziInputSchema.parse(raw), solar = normalized(input), lunar = solar.getLunar(), ec = lunar.getEightChar();
  ec.setSect(input.daySect);
  const end = solarAt(ms(stamp(solar)) + 59000).getLunar().getEightChar();
  end.setSect(input.daySect);
  if (ec.toString() !== end.toString()) fail('出生分钟跨越交节，秒数不明确，暂不能保存确定命盘');
  const extract = (name: string, gz: string, wx: string, ss: string, hg: string[], hs: string[], ny: string, ds: string, xk: string): BaziPillar => ({ name, ganZhi: gz, gan: gz[0], zhi: gz[1], wuXing: wx, shiShen: ss, hidden: hg.map((gan, i) => ({ gan, shiShen: hs[i] })), naYin: ny, diShi: ds, xunKong: xk });
  const pillars = [
    extract('年柱', ec.getYear(), ec.getYearWuXing(), ec.getYearShiShenGan(), ec.getYearHideGan(), ec.getYearShiShenZhi(), ec.getYearNaYin(), ec.getYearDiShi(), ec.getYearXunKong()),
    extract('月柱', ec.getMonth(), ec.getMonthWuXing(), ec.getMonthShiShenGan(), ec.getMonthHideGan(), ec.getMonthShiShenZhi(), ec.getMonthNaYin(), ec.getMonthDiShi(), ec.getMonthXunKong()),
    extract('日柱', ec.getDay(), ec.getDayWuXing(), '日主', ec.getDayHideGan(), ec.getDayShiShenZhi(), ec.getDayNaYin(), ec.getDayDiShi(), ec.getDayXunKong()),
    extract('时柱', ec.getTime(), ec.getTimeWuXing(), ec.getTimeShiShenGan(), ec.getTimeHideGan(), ec.getTimeShiShenZhi(), ec.getTimeNaYin(), ec.getTimeDiShi(), ec.getTimeXunKong()),
  ];
  const yun = ec.getYun(input.gender === '男' ? 1 : 0, input.yunSect), start = yun.getStartSolar();
  const term = yun.isForward() ? lunar.getNextJie() : lunar.getPrevJie();
  const addYears = (years: number) => {
    const year = start.getYear() + years, month = start.getMonth();
    const day = Math.min(start.getDay(), new Date(Date.UTC(year, month, 0)).getUTCDate());
    return stamp(Solar.fromYmdHms(year, month, day, start.getHour(), start.getMinute(), start.getSecond()));
  };
  const dayMaster = ec.getDayGan();
  const result: BaziNatalResult = {
    system: 'bazi', birthSolarDate: solar.toYmd(), birthTime: stamp(solar), lunarDate: lunar.toString(),
    timeIndex: solar.getHour() === 0 ? 0 : Math.floor((solar.getHour() * 60 + solar.getMinute() + 60) / 120),
    pillars, dayMaster, relations: createBaziRelations(pillars.map(pillar => ({ ...pillar, layer: 'natal' as const }))),
    rules: { yearBoundary: 'lichun', monthBoundary: 'jie', timeStandard: 'UTC+08:00', solarTime: false, precision: 'minute', daySect: input.daySect, yunSect: input.yunSect },
    engineMeta: { ...BAZI_ENGINE },
    yun: { forward: yun.isForward(), years: yun.getStartYear(), months: yun.getStartMonth(), days: yun.getStartDay(), hours: yun.getStartHour(), start: stamp(start), term: term.getName(), termTime: stamp(term.getSolar()) },
    decades: yun.getDaYun(13).slice(1).map((d, i) => describeBaziDecade({ pillars, dayMaster }, {
      index: d.getIndex(), ganZhi: d.getGanZhi(), from: addYears(i * 10), to: addYears((i + 1) * 10),
    })), text: '',
  };
  result.text = [
    '八字本命', `出生：${input.calendar === 'solar' ? '阳历' : '农历'} ${input.date}${input.isLeapMonth ? '（闰月）' : ''} ${input.clock}；${input.gender}`,
    `计算时间：${result.birthTime}；分钟输入按 :00 计算；标准时间 UTC+08:00，未作真太阳时修正`,
    `立春换年 · 节令换月 · ${input.daySect === 1 ? '晚子日柱归次日' : '晚子日柱归当日、时柱按次日'} · 起运算法 ${input.yunSect}`,
    ...pillars.map(p => `${p.name} ${p.ganZhi} · ${p.shiShen} · 五行 ${p.wuXing}；藏干 ${p.hidden.map(g => g.gan + ' ' + g.shiShen).join('、')}；纳音 ${p.naYin}；十二长生 ${p.diShi}；旬空 ${p.xunKong}`),
    `本命关系（仅列结构，不推断合化或吉凶）：${result.relations.length ? result.relations.map(item => item.label).join('；') : '无'}`,
    `${yun.isForward() ? '顺排' : '逆排'}；所取节令 ${result.yun.term} ${result.yun.termTime}`,
    `出生后 ${result.yun.years}年${result.yun.months}月${result.yun.days}日${result.yun.hours}小时起运；交运 ${result.yun.start}（按所填钟点推算）`,
    ...result.decades.map(d => `大运 ${d.ganZhi}：[${d.from}, ${d.to})`),
  ].join('\n');
  return result;
}
function termTimes(year: number): number[] {
  return Object.values(Solar.fromYmd(year, 6, 1).getLunar().getJieQiTable()).map(s => ms(stamp(s)));
}
function lichun(year: number): Solar {
  return Solar.fromYmd(year, 6, 1).getLunar().getJieQiTable()['立春'];
}
type NatalPillars = Pick<BaziNatalResult, 'pillars' | 'dayMaster'>;

function describeLuckPeriod(natal: NatalPillars, layer: 'decade' | 'year', name: string, ganZhi: string) {
  const pillar = createLuckPillar(name, ganZhi, natal.dayMaster);
  const relations = createBaziRelations([
    ...natal.pillars.map(item => ({ ...item, layer: 'natal' as const })),
    { ...pillar, layer },
  ]).filter(relation => relation.members.some(member => member.layer === layer));
  return { pillar, relations };
}

function describeBaziDecade(natal: NatalPillars, decade: BaziDecade) {
  return { ...decade, ...describeLuckPeriod(natal, 'decade', '大运', decade.ganZhi) };
}

/** Add display fields to same-engine snapshots without recalculating their natal chart or time intervals. */
export function withBaziDecadeDetails(natal: BaziNatalResult): BaziNatalResult {
  const isDetailed = (decade: BaziDecade) => Boolean(decade.pillar && decade.relations);
  if (!matchesBaziEngine(natal.engineMeta) || natal.decades.every(isDetailed)) return natal;
  return {
    ...natal,
    decades: natal.decades.map(decade => isDetailed(decade) ? decade : describeBaziDecade(natal, decade)),
  };
}

function validateRange(birthTime: string, from: number, to: number) {
  if (from < MIN || to > MAX || from < ms(birthTime) || to <= from) fail('查询包含出生前时间或超出 1901—2099 年范围，请选择完整有效区间');
}

export function describeBaziYear(natal: BaziNatalResult, rawYear: number): BaziYear {
  const year = baziYearSchema.parse(rawYear);
  const first = lichun(year), from = stamp(first), to = stamp(lichun(year + 1));
  validateRange(natal.birthTime, ms(from), ms(to));
  return { year, from, to, ...describeLuckPeriod(natal, 'year', '流年', first.getLunar().getEightChar().getYear()) };
}
export function createBaziView(input: BaziInput, raw: BaziQuery): BaziViewResult {
  const query = baziQuerySchema.parse(raw), natal = createBaziNatal(input);
  const ranges: Array<[number, number]> = [];
  if (query.mode === 'day') {
    const from = ms(validSolarDate(query.date) + 'T00:00:00+08:00');
    ranges.push([from, from + 86400000]);
  } else if (query.mode === 'years') {
    for (const year of [...new Set(query.years)].sort()) ranges.push([ms(stamp(lichun(year))), ms(stamp(lichun(year + 1)))]);
  } else if (query.mode === 'months') {
    validSolarDate(query.startMonth + '-01');
    const [y, m] = query.startMonth.split('-').map(Number);
    ranges.push([Date.UTC(y, m - 1, 1) - 8 * 3600000, Date.UTC(y, m - 1 + query.count, 1) - 8 * 3600000]);
  } else {
    const decade = natal.decades.find(d => d.index === query.index);
    if (!decade) return fail('所选大运不存在');
    ranges.push([ms(decade.from), ms(decade.to)]);
  }
  const segments: BaziSegment[] = [];
  for (const [from, to] of ranges) {
    validateRange(natal.birthTime, from, to);
    const cuts = new Set<number>([from, to]);
    for (let y = solarAt(from).getYear(); y <= solarAt(to - 1).getYear(); y++) for (const t of termTimes(y)) if (t > from && t < to) cuts.add(t);
    for (const d of natal.decades) for (const t of [ms(d.from), ms(d.to)]) if (t > from && t < to) cuts.add(t);
    const times = [...cuts].sort((a, b) => a - b);
    for (let i = 0; i < times.length - 1; i++) {
      const at = times[i], ec = solarAt(at).getLunar().getEightChar();
      const d = natal.decades.find(d => ms(d.from) <= at && at < ms(d.to));
      const yearPillar = createLuckPillar('流年', ec.getYear(), natal.dayMaster);
      const monthPillar = createLuckPillar('流月', ec.getMonth(), natal.dayMaster);
      const decadePillar = d?.pillar ?? null;
      const dynamicPillars = [decadePillar && { ...decadePillar, layer: 'decade' as const }, { ...yearPillar, layer: 'year' as const }, { ...monthPillar, layer: 'month' as const }].filter((pillar): pillar is NonNullable<typeof pillar> => Boolean(pillar));
      const relations = createBaziRelations([
        ...natal.pillars.map(pillar => ({ ...pillar, layer: 'natal' as const })),
        ...dynamicPillars,
      ]).filter(item => item.members.some(member => member.layer !== 'natal'));
      const next: BaziSegment = {
        from: stamp(solarAt(at)), to: stamp(solarAt(times[i + 1])), year: ec.getYear(), month: ec.getMonth(), decade: d?.ganZhi ?? '未交大运', decadeIndex: d?.index ?? null,
        yearPillar, monthPillar, decadePillar, relations,
      };
      const prev = segments.at(-1);
      if (prev && prev.to === next.from && prev.year === next.year && prev.month === next.month && prev.decadeIndex === next.decadeIndex) prev.to = next.to;
      else segments.push(next);
    }
  }
  const text = natal.text + '\n\n八字运势（左闭右开区间；立春流年、节令流月）\n' + segments.map(s => {
    const luck = [s.decadePillar, s.yearPillar, s.monthPillar].filter((pillar): pillar is NonNullable<typeof pillar> => Boolean(pillar));
    return `[${s.from}, ${s.to})\n${luck.map(pillar => `${pillar.name} ${pillar.ganZhi} · ${pillar.shiShen} · 五行 ${pillar.wuXing}；藏干 ${pillar.hidden.map(item => item.gan + ' ' + item.shiShen).join('、')}；纳音 ${pillar.naYin}；十二长生 ${pillar.diShi}；旬空 ${pillar.xunKong}`).join('\n')}\n运限关系（本命与各层运限；仅列结构）：${s.relations.length ? s.relations.map(item => item.label).join('；') : '无'}`;
  }).join('\n');
  return { system: 'bazi', query, natal, segments, text, engineMeta: { ...BAZI_ENGINE } };
}
