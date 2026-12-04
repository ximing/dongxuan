type ElementName = 'metal' | 'wood' | 'water' | 'fire' | 'earth';

const ELEMENT_CHAR: Record<string, ElementName> = { 金: 'metal', 木: 'wood', 水: 'water', 火: 'fire', 土: 'earth' };
const STEM_ELEMENT: Record<string, ElementName> = {
  甲: 'wood', 乙: 'wood', 丙: 'fire', 丁: 'fire', 戊: 'earth', 己: 'earth', 庚: 'metal', 辛: 'metal', 壬: 'water', 癸: 'water',
};
const BRANCH_ELEMENT: Record<string, ElementName> = {
  子: 'water', 丑: 'earth', 寅: 'wood', 卯: 'wood', 辰: 'earth', 巳: 'fire', 午: 'fire', 未: 'earth', 申: 'metal', 酉: 'metal', 戌: 'earth', 亥: 'water',
};
const PICTURE: Record<string, string> = {
  甲: '大树', 乙: '花草', 丙: '太阳', 丁: '灯火', 戊: '高山', 己: '田园', 庚: '刀剑', 辛: '珠玉', 壬: '江河', 癸: '雨露',
  子: '鼠', 丑: '牛', 寅: '虎', 卯: '兔', 辰: '龙', 巳: '蛇', 午: '马', 未: '羊', 申: '猴', 酉: '鸡', 戌: '狗', 亥: '猪',
};
const ELEMENT_LABEL: Record<ElementName, string> = { metal: '金', wood: '木', water: '水', fire: '火', earth: '土' };
const STEMS = '甲乙丙丁戊己庚辛壬癸';

const ELEMENTS = [
  ['金', 'metal'],
  ['木', 'wood'],
  ['水', 'water'],
  ['火', 'fire'],
  ['土', 'earth'],
] as const;

function elementOf(char: string): ElementName | undefined {
  return STEM_ELEMENT[char] ?? BRANCH_ELEMENT[char];
}

function hint(char: string, element: ElementName): string {
  const polarity = STEMS.includes(char) ? (STEMS.indexOf(char) % 2 === 0 ? '阳' : '阴') : '';
  return `${char} · ${polarity}${ELEMENT_LABEL[element]} · ${PICTURE[char]}`;
}

function ElementGlyph({ element }: { element: ElementName }) {
  // The same five shapes appear in the board and its legend; color is a second cue.
  const shape = {
    metal: <><circle cx="12" cy="12" r="8.2" /><rect x="9" y="9" width="6" height="6" rx=".6" /></>,
    wood: <><path d="M12 20v-9" /><path d="M12 14C7.5 14 5 11.2 5 6c4.2.2 7 2.8 7 8Z" /><path d="M12 16c4.5 0 7-2.8 7-8-4.2.2-7 2.8-7 8Z" /></>,
    water: <><path d="M12 3.2C9 7.2 6.1 10.5 6.1 14a5.9 5.9 0 0 0 11.8 0C17.9 10.5 15 7.2 12 3.2Z" /><path d="M8.6 15.2c1.2-.8 2.3-.8 3.4 0s2.2.8 3.4 0" /></>,
    fire: <><path d="M12.5 2.8c.5 2.9-1 4.4-2.8 6.2-.5-1-.7-2.1-.5-3.3C6.7 8 5 11 5 14.3a7 7 0 0 0 14 0c0-3.5-1.7-5.7-4-7.8.1 2.3-.8 3.7-2.5 4.8.2-3-.1-5.8 0-8.5Z" /><path d="M12 19.6c-1.6 0-2.6-1.1-2.6-2.6 0-1.4 1-2.5 2.6-3.7 1.6 1.2 2.6 2.3 2.6 3.7 0 1.5-1 2.6-2.6 2.6Z" /></>,
    earth: <><path d="M3.5 19.5h17" /><path d="M5 16.5 9.3 9l2.5 3.5L15 6.7l4 9.8H5Z" /><path d="M9 16.5h7" /></>,
  }[element];
  return <svg className="gz-mark" viewBox="0 0 24 24" aria-hidden="true">{shape}</svg>;
}

export function GanZhi({ char, size = 'sm', caption = size === 'lg' }: { char: string; size?: 'sm' | 'md' | 'lg'; caption?: boolean }) {
  const element = elementOf(char);
  if (!element) return <span className="gz-plain">{char}</span>;
  return <span className={`gz gz-${size} wx wx-${element}`} title={hint(char, element)}>
    <ElementGlyph element={element} />
    <span className="gz-char">{char}</span>
    {caption ? <small className="gz-name">{PICTURE[char]}</small> : null}
  </span>;
}

export function GanZhiRun({ value, size = 'sm', caption = false }: { value: string; size?: 'sm' | 'md' | 'lg'; caption?: boolean }) {
  return <span className="gz-run">{[...value].map((char, index) => <GanZhi key={`${char}-${index}`} char={char} size={size} caption={caption} />)}</span>;
}

export function ElementRun({ text }: { text: string }) {
  return <span className="wx-run">{[...text].map((char, index) => {
    const element = ELEMENT_CHAR[char];
    return element ? <span key={`${char}-${index}`} className={`wx wx-${element}`}>{char}</span> : <span key={`${char}-${index}`}>{char}</span>;
  })}</span>;
}

export function ElementLegend() {
  return <div className="bazi-board-legend">
    <span>五行</span>
    <ul className="wx-legend">{ELEMENTS.map(([char, element]) => <li key={char} className={`wx wx-${element}`}><ElementGlyph element={element} />{char}</li>)}</ul>
    <span className="gz-hint">图案与颜色表示五行；天干配物象，地支配生肖</span>
  </div>;
}
