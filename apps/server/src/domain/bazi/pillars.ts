import type { BaziPillar } from '@dongxuan/dto';

const STEMS = '甲乙丙丁戊己庚辛壬癸';
const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
const ELEMENTS: Record<string, string> = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
};
const HIDDEN: Record<string, string[]> = {
  子: ['癸'], 丑: ['己', '癸', '辛'], 寅: ['甲', '丙', '戊'], 卯: ['乙'], 辰: ['戊', '乙', '癸'], 巳: ['丙', '庚', '戊'],
  午: ['丁', '己'], 未: ['己', '丁', '乙'], 申: ['庚', '壬', '戊'], 酉: ['辛'], 戌: ['戊', '辛', '丁'], 亥: ['壬', '甲'],
};
const NA_YIN = [
  '海中金', '炉中火', '大林木', '路旁土', '剑锋金', '山头火', '涧下水', '城头土', '白蜡金', '杨柳木',
  '泉中水', '屋上土', '霹雳火', '松柏木', '长流水', '沙中金', '山下火', '平地木', '壁上土', '金箔金',
  '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木', '大溪水', '沙中土', '天上火', '石榴木', '大海水',
];
const STAGES = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];
const CHANG_SHENG: Record<string, string> = { 甲: '亥', 乙: '午', 丙: '寅', 丁: '酉', 戊: '寅', 己: '酉', 庚: '巳', 辛: '子', 壬: '申', 癸: '卯' };
const GENERATES: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const CONTROLS: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };

function sexagenaryIndex(ganZhi: string): number {
  const stem = STEMS.indexOf(ganZhi[0]), branch = BRANCHES.indexOf(ganZhi[1]);
  for (let index = 0; index < 60; index++) if (index % 10 === stem && index % 12 === branch) return index;
  throw new Error(`无效干支：${ganZhi}`);
}

export function baziShiShen(dayMaster: string, gan: string): string {
  const dayElement = ELEMENTS[dayMaster], targetElement = ELEMENTS[gan];
  const samePolarity = STEMS.indexOf(dayMaster) % 2 === STEMS.indexOf(gan) % 2;
  if (targetElement === dayElement) return samePolarity ? '比肩' : '劫财';
  if (GENERATES[targetElement] === dayElement) return samePolarity ? '偏印' : '正印';
  if (GENERATES[dayElement] === targetElement) return samePolarity ? '食神' : '伤官';
  if (CONTROLS[targetElement] === dayElement) return samePolarity ? '七杀' : '正官';
  if (CONTROLS[dayElement] === targetElement) return samePolarity ? '偏财' : '正财';
  throw new Error(`无法计算十神：${dayMaster} / ${gan}`);
}

function diShi(dayMaster: string, zhi: string): string {
  const start = BRANCHES.indexOf(CHANG_SHENG[dayMaster]), target = BRANCHES.indexOf(zhi);
  const forward = STEMS.indexOf(dayMaster) % 2 === 0;
  const offset = (forward ? target - start : start - target + 12) % 12;
  return STAGES[(offset + 12) % 12];
}

/** Builds a luck pillar relative to the natal day master, never the target day's day master. */
export function createLuckPillar(name: string, ganZhi: string, dayMaster: string): BaziPillar {
  if (!STEMS.includes(dayMaster) || ganZhi.length !== 2) throw new Error(`无法生成${name}：${ganZhi}`);
  const gan = ganZhi[0], zhi = ganZhi[1], index = sexagenaryIndex(ganZhi), xunStart = index - index % 10;
  const empty = [BRANCHES[(xunStart + 10) % 12], BRANCHES[(xunStart + 11) % 12]];
  return {
    name, ganZhi, gan, zhi, wuXing: ELEMENTS[gan] + ELEMENTS[zhi], shiShen: baziShiShen(dayMaster, gan),
    hidden: HIDDEN[zhi].map(hidden => ({ gan: hidden, shiShen: baziShiShen(dayMaster, hidden) })),
    naYin: NA_YIN[Math.floor(index / 2)], diShi: diShi(dayMaster, zhi), xunKong: empty.join(''),
  };
}
