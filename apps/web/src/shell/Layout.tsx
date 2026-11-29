import { NavLink, Outlet, useMatch } from 'react-router';
import { NAV, ROUTES } from '@/routes';

export function Layout() {
  const promptWorkspace = Boolean(useMatch('/prompts'));
  const chartWorkspace = Boolean(useMatch('/charts/:id'));
  const shellWidth = `${promptWorkspace ? ' prompt-shell-width' : ''}${chartWorkspace ? ' chart-shell-width' : ''}`;
  return (
    <>
      <a className="skip-link" href="#content">跳到主要内容</a>
      <header className="personal-top">
        <div className={'personal-top-inner' + shellWidth}>
          <NavLink to={ROUTES.home} className="personal-brand">
            <img className="brand-logo" src="/brand/logo.svg" alt="东玄" width="90" height="32" />
          </NavLink>
          <nav className="personal-nav" aria-label="主导航">
            {NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === ROUTES.home}>{label}</NavLink>)}
          </nav>
          <NavLink className="settings-link" to={ROUTES.settings} aria-label="设置">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 3-.6 2.3-2 .9-2.1-.7-2 3.5 1.6 1.6v2.8L2.3 15l2 3.5 2.1-.7 2 .9L9 21h4l.6-2.3 2-.9 2.1.7 2-3.5-1.6-1.6v-2.8L19.7 9l-2-3.5-2.1.7-2-.9L13 3Z" /><circle cx="11" cy="12" r="3" /></svg>
            <span>设置</span>
          </NavLink>
        </div>
      </header>
      <div className={'personal-content' + shellWidth} id="content" tabIndex={-1}>
        <Outlet />
        <footer className="personal-footer"><span>东玄</span><span className="preview-meta">个人排盘与记录</span><span>紫微斗数 · 八字</span></footer>
      </div>
    </>
  );
}
