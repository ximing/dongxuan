import type { BaziRelation, BaziRelationMember } from '@dongxuan/dto';

export const READING_STEPS = [
  {
    id: 'day',
    label: '找日主',
    question: '这张盘以哪个字为参照？',
    prompt: '先读日柱上方的天干。它叫日主，盘上的十神都以它为参照。',
  },
  {
    id: 'month',
    label: '看月令',
    question: '出生时处于什么节令背景？',
    prompt: '看月柱下方的地支，也就是月令，再把它放回年、月、日、时四柱一起看。',
  },
  {
    id: 'clues',
    label: '挑线索',
    question: '哪两处线索值得先核对？',
    prompt: '从高亮的天干十神和本命干支关系中，选两处。点开词条，记下它们所在的柱位和想核对的生活情境。',
  },
  {
    id: 'luck',
    label: '对运年',
    question: '哪个阶段或年份值得并排看？',
    prompt: '先定位当前大运或正在查看的大运，再打开“大运与流年对照”，核对交运和立春时间。',
  },
] as const;

export type ReadingStep = (typeof READING_STEPS)[number]['id'];

type Definition = { meaning: string; question: string };
export type BaziExplanation = Definition & { title: string; places: string[] };

const TEN_GODS: Record<string, Definition> = {
  日主: { meaning: '日柱的天干，是整张盘标记十神的参照。', question: '描述一个工作场景时，哪些是你的选择，哪些是同事或环境带来的影响？' },
  比肩: { meaning: '和日主同五行、同阴阳，常用来观察同辈之间的并行与协作。', question: '两位同事接到相似的任务时，你们会怎么分工？' },
  劫财: { meaning: '和日主同五行、阴阳相异，常用来观察同辈之间如何共享资源。', question: '两组人都要用同一笔预算，你会怎么协商优先顺序？' },
  食神: { meaning: '由日主所生、阴阳相同，常用来观察稳定的表达与产出。', question: '哪项技能让你能按自己的节奏持续交付？' },
  伤官: { meaning: '由日主所生、阴阳相异，常用来观察表达与改动既有做法。', question: '发现流程费时的时候，你会如何提出改动？' },
  偏财: { meaning: '由日主所克、阴阳相同，常用来观察临时机会与资源调度。', question: '突然遇到一个额外项目，你会先评估哪些投入和回报？' },
  正财: { meaning: '由日主所克、阴阳相异，常用来观察有固定安排的资源。', question: '每月有一笔固定收入，你通常怎么安排开销和储蓄？' },
  七杀: { meaning: '克日主、阴阳相同，常用来观察紧迫要求与应对压力。', question: '项目突然提前交付时，你会先保住哪项交付？' },
  正官: { meaning: '克日主、阴阳相异，常用来观察明确的责任、规则和边界。', question: '当审批规则很清楚时，哪些决定可以由你自己负责？' },
  偏印: { meaning: '生日主、阴阳相同，常用来观察从不同渠道吸收支持或知识。', question: '遇到教材里没有的难题时，你会去哪里找方法？' },
  正印: { meaning: '生日主、阴阳相异，常用来观察系统学习与稳定支持。', question: '工作里哪种培训或指导给了你持续的帮助？' },
};

const RELATIONS: Record<BaziRelation['type'], Definition> = {
  天干五合: { meaning: '两个天干落在传统规定的五组配对之一。', question: '两项任务绑定协作时，实际有哪些共同目标？' },
  天干相冲: { meaning: '两个天干落在传统规定的相冲配对中。', question: '当两个目标在同一周争抢时间时，你会先协调什么？' },
  地支六合: { meaning: '两个地支落在传统规定的六组相合配对之一。', question: '日常小组里，哪两个人的做事节奏容易配合？' },
  地支六冲: { meaning: '两个地支落在地支次序中相对的六组配对之一。', question: '当工作调整打乱原本安排，你会怎么重新分配时间？' },
  地支三合: { meaning: '三个地支凑齐传统规定的一组三合。', question: '你最近做成的一件事，有哪三种条件一起起作用？' },
  地支三会: { meaning: '同一季节的三个地支同时出现。', question: '某个阶段，哪些环境条件同时影响了你的日常？' },
  地支相刑: { meaning: '两处或三处地支符合传统所列的刑关系，其中也包括同一个地支重复出现的自刑。', question: '哪一条规则或习惯在同一个场景里反复带来摩擦？' },
  地支相害: { meaning: '两个地支落在传统规定的相害配对中。', question: '有没有两个安排表面都能进行，执行时却互相牵制？' },
  地支相破: { meaning: '两个地支落在传统规定的相破配对中。', question: '合作本来可以开展，哪个交接环节容易让约定落空？' },
};

const HALF_COMBINATION: Definition = {
  meaning: '这一组三合只出现盘面列出的两个地支。',
  question: '一项协作已有两个条件，推进前还需要核对什么？',
};

export function explainTenGod(term: string, place: string): BaziExplanation | undefined {
  const definition = Object.hasOwn(TEN_GODS, term) ? TEN_GODS[term] : undefined;
  return definition && { ...definition, title: term, places: [place] };
}

export function relationMemberPlace(member: BaziRelationMember) {
  const layer = { decade: '大运', year: '流年', month: '流月' };
  const pillar = member.layer === 'natal' ? `本命${member.pillar}` : layer[member.layer];
  return `${pillar}${member.position}`;
}

export function relationMemberLabel(member: BaziRelationMember) {
  return `${relationMemberPlace(member)}${member.value}`;
}

export function explainRelation(relation: BaziRelation): BaziExplanation {
  const partial = relation.type === '地支三合' && !relation.complete;
  return {
    ...(partial ? HALF_COMBINATION : RELATIONS[relation.type]),
    title: partial ? '地支三合 · 半合' : relation.type,
    places: relation.members.map(relationMemberLabel),
  };
}

export function sameRelationSources(left: BaziRelation[], right: BaziRelation[]) {
  // The compared period can be either a decade or a year. What matters is its actual structure and source pillars.
  const signatures = (relations: BaziRelation[]) => relations.map(relation => JSON.stringify([
    relation.type, relation.complete,
    relation.members.map(member => member.layer === 'natal' ? relationMemberLabel(member) : `运限${member.position}${member.value}`).sort(),
  ])).sort();
  return JSON.stringify(signatures(left)) === JSON.stringify(signatures(right));
}
