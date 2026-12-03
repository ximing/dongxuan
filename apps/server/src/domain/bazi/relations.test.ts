import { describe, expect, it } from 'vitest';
import type { BaziRelationLayer } from '@dongxuan/dto';
import { createLuckPillar } from './pillars.js';
import { createBaziRelations } from './relations.js';

const pillar = (name: string, ganZhi: string, layer: BaziRelationLayer = 'natal') => ({ ...createLuckPillar(name, ganZhi, '甲'), layer });

describe('八字干支结构关系', () => {
  it('识别天干五合、相冲和地支六合、六冲、相害、相破', () => {
    const relations = createBaziRelations([
      pillar('年柱', '甲子'), pillar('月柱', '己丑'), pillar('日柱', '庚午'), pillar('时柱', '辛未'),
      { ...pillar('流年', '丙寅'), layer: 'year' }, { ...pillar('流月', '癸酉'), layer: 'month' },
    ]);
    for (const type of ['天干五合', '天干相冲', '地支六合', '地支六冲', '地支相害', '地支相破', '地支相刑'] as const) {
      expect(relations.some(item => item.type === type), type).toBe(true);
    }
    expect(relations.find(item => item.type === '天干五合')?.label).toContain('甲');
    expect(relations.find(item => item.type === '天干五合')?.label).toContain('己');
  });

  it('区分完整三合与半合，并识别三会和自刑', () => {
    const relations = createBaziRelations([
      pillar('年柱', '壬申'), pillar('月柱', '壬子'), pillar('日柱', '丙辰'), pillar('时柱', '壬辰'),
      { ...pillar('流年', '庚午'), layer: 'year' },
    ]);
    expect(relations.some(item => item.type === '地支三合' && item.complete && item.members.length === 3)).toBe(true);
    expect(relations.some(item => item.type === '地支三合' && !item.complete)).toBe(false);
    const half = createBaziRelations([pillar('年柱', '壬申'), pillar('月柱', '壬子'), pillar('日柱', '丙戌')]);
    expect(half.some(item => item.type === '地支三合' && !item.complete)).toBe(true);
    expect(relations.some(item => item.type === '地支相刑' && item.members.every(member => member.value === '辰'))).toBe(true);
    const meeting = createBaziRelations([pillar('年柱', '甲寅'), pillar('月柱', '乙卯'), pillar('日柱', '甲辰')]);
    expect(meeting.some(item => item.type === '地支三会' && item.complete)).toBe(true);
  });

  it('地支重复时列出每一种完整组合，不遗漏跨层运限位置', () => {
    const relations = createBaziRelations([
      pillar('年柱', '庚寅'), pillar('月柱', '壬午'), pillar('日柱', '丙戌'),
      { ...pillar('流年', '甲午'), layer: 'year' },
    ]);
    const complete = relations.filter(item => item.type === '地支三合' && item.complete);
    expect(complete).toHaveLength(2);
    expect(relations.some(item => item.type === '地支三合' && !item.complete)).toBe(false);
  });

  it('关系保留来源层级与柱位，且不输出合化或吉凶判断', () => {
    const relations = createBaziRelations([pillar('年柱', '甲子'), { ...pillar('流年', '己丑'), layer: 'year' }]);
    expect(relations[0].members).toEqual(expect.arrayContaining([
      expect.objectContaining({ layer: 'natal', pillar: '年柱', position: '天干', value: '甲' }),
      expect.objectContaining({ layer: 'year', pillar: '流年', position: '天干', value: '己' }),
    ]));
    expect(relations.every(item => !/合化|吉|凶/.test(item.label))).toBe(true);
  });
});
