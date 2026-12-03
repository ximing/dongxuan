import { describe, expect, it } from 'vitest';
import { Solar } from 'lunar-typescript';
import { baziShiShen, createLuckPillar } from './pillars.js';

describe('八字运限柱计算', () => {
  it('十神以本命日主为中心，阴阳与同异五行关系正确', () => {
    expect('甲乙丙丁戊己庚辛壬癸'.split('').map(gan => baziShiShen('甲', gan))).toEqual([
      '比肩', '劫财', '食神', '伤官', '偏财', '正财', '七杀', '正官', '偏印', '正印',
    ]);
  });

  it('四柱全部字段与 lunar-typescript 的同日主结果一致', () => {
    for (const [year, month, day, hour] of [[1992, 2, 2, 12], [2000, 2, 29, 23], [2024, 2, 4, 16], [2025, 7, 15, 7]]) {
      const ec = Solar.fromYmdHms(year, month, day, hour, 0, 0).getLunar().getEightChar();
      const dayMaster = ec.getDayGan();
      for (const pillar of ['Year', 'Month', 'Day', 'Time'] as const) {
        const actual = createLuckPillar(pillar, ec[`get${pillar}`](), dayMaster);
        expect(actual.gan).toBe(ec[`get${pillar}Gan`]());
        expect(actual.zhi).toBe(ec[`get${pillar}Zhi`]());
        expect(actual.wuXing).toBe(ec[`get${pillar}WuXing`]());
        expect(actual.shiShen).toBe(pillar === 'Day' ? '比肩' : ec[`get${pillar}ShiShenGan`]());
        expect(actual.hidden).toEqual(ec[`get${pillar}HideGan`]().map((gan, index) => ({ gan, shiShen: ec[`get${pillar}ShiShenZhi`]()[index] })));
        expect(actual.naYin).toBe(ec[`get${pillar}NaYin`]());
        expect(actual.diShi).toBe(ec[`get${pillar}DiShi`]());
        expect(actual.xunKong).toBe(ec[`get${pillar}XunKong`]());
      }
    }
  });
});
