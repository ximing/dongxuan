import type { ReactNode } from 'react';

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

function Mark({ children }: { children: ReactNode }) {
  return <svg className="gz-mark" viewBox="0 0 24 24" aria-hidden="true">{children}</svg>;
}

function Glyph({ char }: { char: string }) {
  switch (char) {
    case '甲':
      return <Mark>
        <path d="M12 3c2.8 0 5 2 5 4.6 0 1.7-.8 3-2 3.8.3.8.2 1.7-.4 2.4H9.4c-.6-.7-.7-1.6-.4-2.4-1.2-.8-2-2.1-2-3.8C7 5 9.2 3 12 3z" />
        <path d="M10.7 13.6h2.6V21h-2.6z" />
      </Mark>;
    case '乙':
      return <Mark>
        <path d="M10.2 20.6c.7-3.4 1.8-5.5 3.6-7.4-1 1.8-1.8 2.8-3 4.4-.7 1-1.1 2.2-1.3 3z" />
        <path d="M12.8 13C9.4 12.5 7.2 10.4 7 8c2.8.5 4.6 2 5.8 5z" />
        <path d="M13.6 11.2c2.8-1.8 5.2-1.1 6 .9-2.6.8-4.4.4-6-.9z" />
        <circle cx="15.4" cy="7.8" r="1.6" />
      </Mark>;
    case '丙':
      return <Mark>
        <circle cx="12" cy="12" r="3.5" />
        <path className="gz-line" d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M18.5 5.5l-1.9 1.9M7.4 16.6l-1.9 1.9" />
      </Mark>;
    case '丁':
      return <Mark>
        <path fillRule="evenodd" d="M12 2.8c.8 2.4-.6 3.8-1.4 5.1 2 .2 4.8 2 4.8 5.3 0 3.6-2.4 6.6-5.6 6.6S4.2 16.8 4.2 13.2c0-2.8 1.8-4.6 3.2-6.2.4 1.5 1.3 2.4 2 2.8C8.8 7.6 10 5.2 12 2.8zm-.1 8.4c.9 1.3.2 2.8-.7 3.6 1.1.2 2.4 1.3 2.4 2.6 0 1.5-1.1 2.6-2.4 2.6s-2.4-1.1-2.4-2.6c0-1.1.7-2 1.3-2.6.2.7.7 1.1 1 1.3-.3-.9 0-1.8.8-2.9z" />
      </Mark>;
    case '戊':
      return <Mark>
        <path d="M2.2 19.4 8.6 8.2l3.5 5L16.6 5.2l5.2 14.2H2.2z" />
      </Mark>;
    case '己':
      return <Mark>
        <path fillRule="evenodd" d="M4 5h16v14H4V5zm2.15 2.15h5.1v4.15h-5.1zm6.6 0h5.1v4.15h-5.1zM6.15 12.7h5.1v4.15h-5.1zm6.6 0h5.1v4.15h-5.1z" />
      </Mark>;
    case '庚':
      return <Mark>
        <path d="M11.1 1.8h1.8l.5 1.5h-2.8zM10.6 3.3h2.8V16.4h-2.8zM8.2 16.4h7.6v1.8H8.2zM11.1 18.2h1.8v3.2h-1.8z" />
      </Mark>;
    case '辛':
      return <Mark>
        <path d="M7.4 9.2 12 4.6 16.6 9.2v4.2L12 18.8 7.4 13.4V9.2z" />
        <path className="gz-line" d="M18.2 4.2v2.2M17.1 5.3h2.2" />
      </Mark>;
    case '壬':
      return <Mark>
        <path className="gz-line" d="M3 8c1.6 1.5 3.2 1.5 4.8 0S11 6.5 12.6 8s3.2 1.5 4.8 0 3.2-1.5 4.6 0M3 12.4c1.6 1.5 3.2 1.5 4.8 0s3.2-1.5 4.8 0 3.2 1.5 4.8 0 3.2-1.5 4.6 0M3 16.8c1.6 1.5 3.2 1.5 4.8 0s3.2-1.5 4.8 0 3.2 1.5 4.8 0 3.2-1.5 4.6 0" />
      </Mark>;
    case '癸':
      return <Mark>
        <path d="M8.1 9.4c0-2.2 1.7-4.8 1.7-4.8s1.7 2.6 1.7 4.8a1.7 1.7 0 0 1-3.4 0z" />
        <path d="M13.4 14.6c0-2.6 2-5.6 2-5.6s2 3 2 5.6a2 2 0 0 1-4 0z" />
        <path d="M5.4 16c0-2 1.5-4.2 1.5-4.2s1.5 2.2 1.5 4.2a1.5 1.5 0 0 1-3 0z" />
      </Mark>;
    case '子':
      return <Mark>
        <path className="gz-line" d="M7.4 15.2c-2.6.4-3.8 2.4-2 3.6" />
        <ellipse cx="10.8" cy="15.8" rx="4.8" ry="3.3" />
        <circle cx="16.1" cy="13.5" r="3.15" />
        <circle cx="17.5" cy="10" r="1.55" />
        <ellipse cx="18.7" cy="14.4" rx="1.2" ry=".75" />
      </Mark>;
    case '丑':
      return <Mark>
        <path className="gz-line" d="M8 11.2C6.2 7.4 5.2 4.8 7.6 4M16 11.2c1.8-3.8 2.8-6.4.4-7.2" />
        <path fillRule="evenodd" d="M6.6 11h10.8v6.2a3.2 3.2 0 0 1-3.2 3.2h-4.4a3.2 3.2 0 0 1-3.2-3.2V11zm2.5 4.2h5.8v2.1a1.2 1.2 0 0 1-1.2 1.2h-3.4a1.2 1.2 0 0 1-1.2-1.2v-2.1z" />
      </Mark>;
    case '寅':
      return <Mark>
        <path d="M7.2 10.2 8.7 5.6l2.2 3.2zM16.8 10.2 15.3 5.6 13.1 8.8z" />
        <path fillRule="evenodd" d="M12 8.2a5.6 5.6 0 1 0 0 11.2 5.6 5.6 0 0 0 0-11.2zM8.7 12.2h1.8v1.05H8.7zm4.8 0h1.8v1.05h-1.8zM9.2 15.1h5.6v1.05H9.2z" />
      </Mark>;
    case '卯':
      return <Mark>
        <path d="M8.8 13.6C8 7.2 9.3 3.6 10.8 3.6c1.3 0 1.8 3 1.4 6.6-.9.8-2.2 2-3.4 3.4z" />
        <path d="M15.2 13.6c.8-6.4-.5-10-2-10-1.3 0-1.8 3-1.4 6.6.9.8 2.2 2 3.4 3.4z" />
        <circle cx="12" cy="16.2" r="4.5" />
      </Mark>;
    case '辰':
      return <Mark>
        <path d="M14.2 7.4 15.4 3.2l1.1 3.6zM16.6 6.6 18.6 3.4l.2 3.6z" />
        <path fillRule="evenodd" d="M8.2 13.2c.6-3.6 3.4-5.8 6.4-5 1.2.3 2.2 1.2 2.8 2.2l2.4-.6-1.2 2.2 2.2 1.2-2.8.8c-.2 1.8-1.8 3.2-3.8 3.2-3 .2-5.6-1.8-6-3.8zm5.6-.6 2.4-.2.6 1.2-2.6.6-.4-1.6z" />
        <path className="gz-line" d="M8.4 14.8c-2.2 1.2-3.6 3-2.2 4.6M16.8 11.2c1.8.6 3.2-.2 4-.8" />
      </Mark>;
    case '巳':
      return <Mark>
        <path className="gz-line" d="M6.6 8.2c2.6 0 3 3.2 5.6 3.2s2.8-3.2 5.6-3.2c.2 2.8-1.4 4.2-3.2 5.8-2 1.6-2.8 3.2-2.8 6" />
        <circle cx="5.8" cy="7.6" r="1.7" />
        <path className="gz-line" d="M4.4 7.2 3.2 6.2M4.6 8.4 3.4 9" />
      </Mark>;
    case '午':
      return <Mark>
        <path d="M4.8 18.6c.8-2.8 2.6-4.2 5-4.4.1-1.6 1-3 2.2-4L10.2 6.4l1.6 1.4 2.6-.2 2.4 2.2-1.2 1.2 1.6 2.2h-2.4c0 1.6-.6 3.2-.6 4.8H4.8z" />
        <path d="M13.6 7.4 12.6 4.2l2 .8z" />
        <path d="M9.2 9.6 7.4 7.2l1.2 3.2zM10.6 10.4 8.8 8.2l1.2 3z" />
      </Mark>;
    case '未':
      return <Mark>
        <path className="gz-line" d="M8.6 10.6c-2.2-1.2-2.8-3.8-1-4.8 1.4-.8 2.6.6 2 2.2M15.4 10.6c2.2-1.2 2.8-3.8 1-4.8-1.4-.8-2.6.6-2 2.2" />
        <circle cx="12" cy="14.4" r="4.7" />
        <path className="gz-line" d="M12 18.2v2.4" />
      </Mark>;
    case '申':
      return <Mark>
        <circle cx="6.6" cy="12.2" r="2.05" />
        <circle cx="17.4" cy="12.2" r="2.05" />
        <circle cx="12" cy="12.2" r="4.7" />
        <path className="gz-line" d="M15 16.4c1.8 1.8 3.8 2.2 4.6.6.8-1.6-.8-2.6-2.4-1.8" />
      </Mark>;
    case '酉':
      return <Mark>
        <circle cx="9.2" cy="8.2" r="1.45" />
        <circle cx="11.5" cy="6.8" r="1.6" />
        <circle cx="13.7" cy="8" r="1.4" />
        <ellipse cx="11" cy="14.2" rx="4.3" ry="3.5" />
        <path d="M14.6 13.2h4.2L15.2 15z" />
        <path d="M7.4 12.6C5.2 10.6 4.6 8 5.8 6.8c.4 1.8 1.4 3.2 3 4" />
      </Mark>;
    case '戌':
      return <Mark>
        <circle cx="13" cy="12" r="4.8" />
        <path d="M11.4 7.2C8 8.2 6.6 12.4 8 15.8c2-1.6 3.4-4 3.6-6.6.2-1.4.1-2.2-.2-2z" />
        <path d="M16.6 11.4H21l-.5 2.8h-3.6v-2.8z" />
        <path className="gz-line" d="M6.2 14.2c-1.8-1.2-2-3.2-.2-3.4" />
      </Mark>;
    case '亥':
      return <Mark>
        <path d="M7 8.8 5.2 5.2 9 7.6zM12.4 8.2 13.6 4.6 16 8.2z" />
        <circle cx="10.6" cy="13" r="5" />
        <path fillRule="evenodd" d="M14.2 13.6a2.4 1.8 0 1 0 4.8 0 2.4 1.8 0 0 0-4.8 0zm1.15 0a.4.4 0 1 0 .8 0 .4.4 0 0 0-.8 0zm1.35 0a.4.4 0 1 0 .8 0 .4.4 0 0 0-.8 0z" />
      </Mark>;
    default:
      return null;
  }
}

export function GanZhi({ char, size = 'sm', caption = size === 'lg' }: { char: string; size?: 'sm' | 'md' | 'lg'; caption?: boolean }) {
  const element = elementOf(char);
  if (!element) return <span className="gz-plain">{char}</span>;
  return <span className={`gz gz-${size} wx wx-${element}`} title={hint(char, element)}>
    <Glyph char={char} />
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
    <ul className="wx-legend">{ELEMENTS.map(([char, element]) => <li key={char} className={`wx wx-${element}`}><span className="wx-swatch" aria-hidden="true" />{char}</li>)}</ul>
    <span className="gz-hint">天干配物象，地支配生肖</span>
  </div>;
}
