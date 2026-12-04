import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BaziRelation, BaziRelationMember } from '@dongxuan/dto';
import { explainRelation, explainTenGod, sameRelationSources } from '../src/pages/bazi/learning';

test('十一处十神与日主词条包含白话解释、当前柱位和观察提问', () => {
  const place = '本命月柱地支丑藏干己';
  for (const name of ['比肩', '劫财', '食神', '伤官', '偏财', '正财', '七杀', '正官', '偏印', '正印', '日主']) {
    const result = explainTenGod(name, place);
    assert.equal(result?.title, name);
    assert.deepEqual(result.places, [place]);
    assert.ok(result.meaning);
    assert.match(result.question, /？$/);
  }
  assert.equal(explainTenGod('旧词条', place), undefined);
});

const natal: BaziRelationMember = { layer: 'natal', pillar: '日柱', position: '地支', value: '申' };
const year: BaziRelationMember = { layer: 'year', pillar: '流年', position: '地支', value: '子' };
const half: BaziRelation = { type: '地支三合', members: [natal, year], complete: false, label: '' };

test('用服务端参与关系的位置解释半合、三合和其余结构关系', () => {
  const partial = explainRelation(half);
  assert.equal(partial.title, '地支三合 · 半合');
  assert.deepEqual(partial.places, ['本命日柱地支申', '流年地支子']);
  const complete = explainRelation({
    ...half, complete: true,
    members: [...half.members, { layer: 'natal', pillar: '月柱', position: '地支', value: '辰' }],
  });
  assert.equal(complete.title, '地支三合');
  assert.notEqual(complete.meaning, partial.meaning);
  assert.equal(complete.places[2], '本命月柱地支辰');
  const types: BaziRelation['type'][] = ['天干五合', '天干相冲', '地支六合', '地支六冲', '地支三会', '地支相刑', '地支相害', '地支相破'];
  for (const type of types) {
    const definition = explainRelation({ ...half, type, complete: true });
    assert.ok(definition.meaning);
    assert.match(definition.question, /？$/);
  }
});

test('运年对照按关系和本命来源标差异', () => {
  const decade: BaziRelationMember = { ...year, layer: 'decade', pillar: '大运' };
  assert.equal(sameRelationSources([half], [{ ...half, members: [decade, natal] }]), true);
  assert.equal(sameRelationSources([half], [{ ...half, members: [{ ...natal, pillar: '月柱' }, decade] }]), false);
  assert.equal(sameRelationSources([half], [{ ...half, complete: true }]), false);
  assert.equal(sameRelationSources([half], []), false);
});
