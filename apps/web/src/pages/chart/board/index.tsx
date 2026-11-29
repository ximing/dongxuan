import { bindServices, observer, useService } from '@rabjs/react';
import type { HoroscopeLayer, PalaceView, StarView, ZiweiNatalResult } from '@dongxuan/dto';
import { Button } from '@/components/ui';
import { BoardService } from './board.service';

const AREA: Record<string, string> = { 巳: 'si', 午: 'wu', 未: 'wei', 申: 'shen', 辰: 'chen', 酉: 'you', 卯: 'mao', 戌: 'xu', 寅: 'yin', 丑: 'chou', 子: 'zi', 亥: 'hai' };

function Stars({ stars }: { stars: StarView[] }) {
  return <>{stars.map((star, index) => <span className="star" key={star.name + index}>{star.name}{star.brightness ? <small>{star.brightness}</small> : null}{star.mutagen ? <span className="mutagen">化{star.mutagen}</span> : null}</span>)}</>;
}

function Palace({ palace, layer, selected, onClick }: { palace: PalaceView; layer?: HoroscopeLayer; selected: boolean; onClick: () => void }) {
  return <Button type="button" onClick={onClick} data-palace={palace.name} className={`palace ${palace.name === '命宫' ? 'soul' : ''} ${selected ? 'selected' : ''}`} style={{ gridArea: AREA[palace.earthlyBranch] }} aria-label={`${palace.earthlyBranch}${palace.name}`} aria-pressed={selected}>
    <div className="palace-head"><span className="palace-branch">{palace.heavenlyStem}{palace.earthlyBranch}</span>{palace.isBodyPalace ? <em>身</em> : null}<strong>{palace.name}</strong></div>
    {layer ? <div className="flow-palace">{layer.name} · {layer.palaceNames[palace.index]}</div> : null}
    <div className="stars">{palace.majorStars.length ? <Stars stars={palace.majorStars} /> : <span className="muted">空宫</span>}</div>
    <div className="stars minor"><Stars stars={palace.minorStars} /></div>
    <div className="stars adjective"><Stars stars={palace.adjectiveStars} /></div>
    {layer?.stars[palace.index]?.length ? <div className="flow-palace flow-stars"><span>流曜</span><Stars stars={layer.stars[palace.index]} /></div> : null}
    <div className="palace-bottom"><span>{palace.changsheng12} · {palace.boshi12}</span><span>{palace.decadal.range.join('–')} 岁</span></div>
  </Button>;
}

const BoardContent = observer(function BoardContent({ chart, layer, title }: { chart: ZiweiNatalResult; layer?: HoroscopeLayer; title?: string }) {
  const service = useService(BoardService);
  const palace = service.selected === null ? null : chart.palaces[service.selected];
  return <>
    <div className="view-switch">
      <p>逐宫阅读，点击宫位查看完整星曜</p>
      <Button variant="default" size="sm" onClick={() => service.toggleFull()}>{service.full ? '逐宫阅读' : '查看完整盘'}</Button>
    </div>
    <div className={`board-scroll ${service.full ? 'full-board' : ''}`}>
      <div className="board" role="group" aria-label="紫微十二宫">
        {chart.palaces.map((item) => <Palace key={item.index} palace={item} layer={layer} selected={service.selected === item.index} onClick={() => service.toggle(item.index)} />)}
        <section className="board-center">
          <div className="center-mark"><span>紫微斗数</span>{layer ? <small>{layer.name}</small> : null}</div>
          <h2>{title || chart.title}</h2>
          <p className="center-profile"><span>{chart.gender}</span><span>{chart.zodiac}</span><span>{chart.fiveElementsClass}</span></p>
          <dl className="center-birth">
            <div><dt>阳历</dt><dd>{chart.solarDate}</dd></div>
            <div><dt>农历</dt><dd>{chart.lunarDate}</dd></div>
            <div><dt>时辰</dt><dd>{chart.time} {chart.timeRange}</dd></div>
          </dl>
          <p className="center-detail"><span>命主 {chart.soul}</span><span>身主 {chart.body}</span></p>
        </section>
      </div>
    </div>
    {!service.full ? <div className="mobile-palace-list">{chart.palaces.map((item) => <Palace key={item.index} palace={item} layer={layer} selected={service.selected === item.index} onClick={() => service.toggle(item.index)} />)}</div> : null}
    {palace ? <section className="palace-detail" aria-label={`${palace.name}详情`}>
      <div className="palace-detail-heading"><h2>{palace.heavenlyStem}{palace.earthlyBranch} · {palace.name}</h2><Button variant="ghost" size="sm" onClick={() => service.clear()}>收起</Button></div>
      <dl className="palace-detail-grid">
        <div><dt>主星</dt><dd>{palace.majorStars.map((star) => star.name + (star.brightness ? `（${star.brightness}）` : '') + (star.mutagen ? `化${star.mutagen}` : '')).join('、') || '无'}</dd></div>
        <div><dt>辅星</dt><dd>{palace.minorStars.map((star) => star.name).join('、') || '无'}</dd></div>
        <div><dt>杂曜</dt><dd>{palace.adjectiveStars.map((star) => star.name).join('、') || '无'}</dd></div>
        <div><dt>神煞</dt><dd>{[palace.changsheng12, palace.boshi12, palace.jiangqian12, palace.suiqian12].join('、')}</dd></div>
        <div><dt>大限</dt><dd>{palace.decadal.range.join('–')} 岁</dd></div>
        {layer ? <div><dt>{layer.name}</dt><dd>叠入{layer.palaceNames[palace.index]}；流曜：{layer.stars[palace.index]?.map((star) => star.name).join('、') || '无'}</dd></div> : null}
      </dl>
    </section> : null}
  </>;
});

export const Board = bindServices(BoardContent, [BoardService]);
