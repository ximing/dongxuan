import type { BaziPillar, BaziRelation, BaziRelationLayer, BaziRelationMember } from '@dongxuan/dto';

export type BaziRelationPillar = BaziPillar & { layer: BaziRelationLayer };
type RelationItem = { pillar: BaziRelationPillar; member: BaziRelationMember };
type PairRule = { type: BaziRelation['type']; pairs: string[] };
const pairKey = (a: string, b: string) => [a, b].sort().join('');
const PAIR_RULES: PairRule[] = [
  { type: '天干五合', pairs: ['甲己', '乙庚', '丙辛', '丁壬', '戊癸'].map(pair => pairKey(pair[0], pair[1])) },
  { type: '天干相冲', pairs: ['甲庚', '乙辛', '丙壬', '丁癸'].map(pair => pairKey(pair[0], pair[1])) },
  { type: '地支六合', pairs: ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'].map(pair => pairKey(pair[0], pair[1])) },
  { type: '地支六冲', pairs: ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'].map(pair => pairKey(pair[0], pair[1])) },
  { type: '地支相害', pairs: ['子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌'].map(pair => pairKey(pair[0], pair[1])) },
  { type: '地支相破', pairs: ['子酉', '丑辰', '寅亥', '卯午', '巳申', '未戌'].map(pair => pairKey(pair[0], pair[1])) },
];
const TRIOS = [
  { type: '地支三合' as const, groups: ['申子辰', '亥卯未', '寅午戌', '巳酉丑'] },
  { type: '地支三会' as const, groups: ['亥子丑', '寅卯辰', '巳午未', '申酉戌'] },
];
const HALF_COMBINATIONS = ['申子', '子辰', '亥卯', '卯未', '寅午', '午戌', '巳酉', '酉丑'].map(pair => pairKey(pair[0], pair[1]));
const PUNISHMENT_PAIRS = ['寅巳', '巳申', '寅申', '丑戌', '戌未', '丑未', '子卯', '辰辰', '午午', '酉酉', '亥亥'].map(pair => pairKey(pair[0], pair[1]));
const PUNISHMENT_TRIOS = ['寅巳申', '丑未戌'];
const memberName = (member: BaziRelationMember) => member.layer === 'natal'
  ? `本命${member.pillar}${member.position}${member.value}`
  : `${{ decade: '大运', year: '流年', month: '流月' }[member.layer]}${member.position}${member.value}`;

function relation(type: BaziRelation['type'], members: BaziRelationMember[], complete = true): BaziRelation {
  return { type, members, label: `${type}：${members.map(memberName).join(' · ')}`, complete };
}

function groupCombinations(group: string, source: RelationItem[]): RelationItem[][] {
  let combinations: RelationItem[][] = [[]];
  for (const value of group) {
    const matches = source.filter(item => item.member.value === value);
    if (!matches.length) return [];
    combinations = combinations.flatMap(combination => matches.map(item => [...combination, item]));
  }
  return combinations;
}

function coveredByComplete(results: BaziRelation[], type: BaziRelation['type'], members: BaziRelationMember[]): boolean {
  return results.some(item => item.type === type && item.complete && members.every(member => item.members.includes(member)));
}

/** Reports structural relationships only; combination does not imply transformation or a fortune judgement. */
export function createBaziRelations(pillars: BaziRelationPillar[]): BaziRelation[] {
  const results: BaziRelation[] = [];
  const stems = pillars.map(pillar => ({ pillar, member: { layer: pillar.layer, pillar: pillar.name, position: '天干' as const, value: pillar.gan } }));
  const branches = pillars.map(pillar => ({ pillar, member: { layer: pillar.layer, pillar: pillar.name, position: '地支' as const, value: pillar.zhi } }));
  for (const rule of PAIR_RULES) {
    const source = rule.type.startsWith('天干') ? stems : branches;
    for (let i = 0; i < source.length; i++) for (let j = i + 1; j < source.length; j++) {
      if (rule.pairs.includes(pairKey(source[i].member.value, source[j].member.value))) results.push(relation(rule.type, [source[i].member, source[j].member]));
    }
  }
  for (const trio of TRIOS) for (const group of trio.groups) {
    for (const combination of groupCombinations(group, branches)) results.push(relation(trio.type, combination.map(item => item.member)));
  }
  for (const group of PUNISHMENT_TRIOS) {
    for (const combination of groupCombinations(group, branches)) results.push(relation('地支相刑', combination.map(item => item.member)));
  }
  for (let i = 0; i < branches.length; i++) for (let j = i + 1; j < branches.length; j++) {
    const key = pairKey(branches[i].member.value, branches[j].member.value);
    const members = [branches[i].member, branches[j].member];
    if (HALF_COMBINATIONS.includes(key) && !coveredByComplete(results, '地支三合', members)) results.push(relation('地支三合', members, false));
    if (PUNISHMENT_PAIRS.includes(key) && !coveredByComplete(results, '地支相刑', members)) results.push(relation('地支相刑', members));
  }
  return results;
}
