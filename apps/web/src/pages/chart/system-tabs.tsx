import { ButtonLink } from '@/components/ui';
export function SystemTabs({id,system}:{id:string;system:'ziwei'|'bazi'}) {
  return <nav className="system-tabs chart-system-tabs bazi-system-tabs" aria-label="命盘体系">
    <ButtonLink to={`/charts/${id}?system=ziwei`} variant={system==='ziwei'?'primary':'default'} aria-current={system==='ziwei'?'page':undefined}>紫微斗数</ButtonLink>
    <ButtonLink to={`/charts/${id}?system=bazi`} variant={system==='bazi'?'primary':'default'} aria-current={system==='bazi'?'page':undefined}>八字</ButtonLink>
  </nav>;
}
