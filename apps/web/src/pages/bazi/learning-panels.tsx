import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import type { BaziRelation } from '@dongxuan/dto';
import { Button, Disclosure, Modal, Textarea } from '@/components/ui';
import { explainRelation, explainTenGod, READING_STEPS, type BaziExplanation, type ReadingStep } from './learning';

const GlossaryContext = createContext<(explanation: BaziExplanation) => void>(() => undefined);

export function BaziGlossary({ children }: { children: ReactNode }) {
  const [explanation, setExplanation] = useState<BaziExplanation | null>(null);
  return <GlossaryContext value={setExplanation}>
    {children}
    <Modal open={Boolean(explanation)} title={explanation?.title ?? ''} onClose={() => setExplanation(null)} className="bazi-glossary">
      {explanation && <>
        <dl>
          <div><dt>白话含义</dt><dd>{explanation.meaning}</dd></div>
          <div><dt>盘面位置</dt><dd>{explanation.places.join('、')}</dd></div>
          <div><dt>可以观察</dt><dd>{explanation.question}</dd></div>
        </dl>
        <p className="field-note">结构事实不自动等于吉凶或合化。生活提问用于核对实际经历。</p>
      </>}
    </Modal>
  </GlossaryContext>;
}

export function TenGod({ term, place }: { term: string; place: string }) {
  const show = useContext(GlossaryContext);
  const explanation = explainTenGod(term, place);
  return explanation
    ? <Button className="bazi-term" aria-haspopup="dialog" aria-label={`${term}，${place}，查看释义`} onClick={() => show(explanation)}>{term}</Button>
    : <>{term}</>;
}

export function RelationTerm({ relation }: { relation: BaziRelation }) {
  const show = useContext(GlossaryContext);
  const explanation = explainRelation(relation);
  return <Button className="tag bazi-term" aria-haspopup="dialog"
    aria-label={`${explanation.title}，${explanation.places.join('、')}，查看释义`}
    onClick={() => show(explanation)}>{explanation.title}</Button>;
}

type Drafts = Partial<Record<ReadingStep, string>>;
const GUIDE_MARKERS: Record<ReadingStep, string> = {
  day: 'bazi-guide-day', month: 'bazi-guide-month', clues: 'bazi-guide-clues', luck: 'bazi-guide-luck',
};

export function ReadingGuide({ baseId, onStep }: { baseId: string; onStep: (step: ReadingStep | null) => void }) {
  const storageKey = `dongxuan:bazi:reading:${baseId}`;
  const [drafts, setDrafts] = useState<Drafts>(() => {
    try { return JSON.parse(sessionStorage.getItem(storageKey) ?? 'null') ?? {}; }
    catch { return {}; }
  });
  const [step, setStep] = useState<ReadingStep>('day');
  const active = READING_STEPS.find(item => item.id === step)!;
  const selectedStep = useRef(step);
  return <Disclosure className="bazi-reading-guide" summary="看盘引导" onToggle={event => onStep(event.currentTarget.open ? selectedStep.current : null)}>
    <ol className="bazi-guide-steps" aria-label="阅读顺序">
      {READING_STEPS.map((item, index) => <li key={item.id}>
        <Button variant={step === item.id ? 'primary' : 'default'} size="sm" aria-pressed={step === item.id}
          onClick={() => { selectedStep.current = item.id; setStep(item.id); onStep(item.id); }}>
          <span aria-hidden="true">{index + 1}</span> {item.label}
        </Button>
      </li>)}
    </ol>
    <div className="bazi-guide-question" aria-live="polite">
      <strong>{active.question}</strong>
      <p>{active.prompt}</p>
    </div>
    <div className="bazi-guide-actions">
      <Button size="sm" variant="default" onClick={() => {
        const target = document.getElementById(GUIDE_MARKERS[step]);
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ block: 'center', inline: 'nearest' });
      }}>定位盘面</Button>
      <label className="field"><span>我的观察 <small>暂存于当前浏览器标签页</small></span>
        <Textarea rows={2} maxLength={300} value={drafts[step] ?? ''} placeholder="记下这一处事实，以及想核对的问题"
          onChange={event => {
            const next = { ...drafts, [step]: event.target.value };
            setDrafts(next);
            try { sessionStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Keep the draft in this panel if storage is unavailable. */ }
          }} />
      </label>
    </div>
  </Disclosure>;
}
