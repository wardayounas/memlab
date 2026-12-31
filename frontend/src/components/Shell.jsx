import { Layers, LayoutGrid, LogOut, MemoryStick, Menu, Route, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../utils/auth.jsx';
import { algorithmName, MODULES, plural } from '../utils/labels';
import { useScenarios } from '../utils/scenarios.jsx';
import Logo from './Logo.jsx';
import Scroll from './Scroll.jsx';

const LINKS = [
  ['/', 'Dashboard', LayoutGrid],
  [MODULES.allocation.path, MODULES.allocation.title, MemoryStick],
  [MODULES.paging.path, MODULES.paging.title, Route],
  [MODULES.replacement.path, MODULES.replacement.title, Layers]
];

export default function Shell() {
  const { user, logOut } = useAuth();
  const { scenarios } = useScenarios();
  const { pathname, search } = useLocation();
  const [open, setOpen] = useState(false);
  const active = LINKS.findIndex(([path]) => path === pathname);

  useEffect(() => setOpen(false), [pathname, search]);

  return (
    <div className="shell">
      <header className="mobile-bar glass">
        <Logo />
        <button className="icon" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
      </header>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <aside className={`sidebar glass ${open ? 'open' : ''}`}>
        <Logo />
        <nav className="menu" aria-label="Main">
          <span className="menu-marker" style={{ '--active': active }} />
          {LINKS.map(([path, title, Icon]) => (
            <Link key={path} to={path} aria-current={path === pathname ? 'page' : undefined}>
              <Icon aria-hidden="true" />
              {title}
            </Link>
          ))}
        </nav>

        <nav className="tracked" aria-label="Saved scenarios">
          <h2>Saved scenarios</h2>
          {scenarios?.length === 0 && <p>Saved workloads show up here.</p>}
          <Scroll>
            <ul>
              {scenarios?.map(({ id, name, module, algorithm, runs }) => {
                const to = `${MODULES[module].path}?scenario=${id}`;
                return (
                  <li key={id}>
                    <Link to={to} aria-current={pathname + search === to ? 'page' : undefined}>
                      <span>{name}</span>
                      <small>{[algorithmName(module, algorithm), plural(runs, 'run')].filter(Boolean).join(', ')}</small>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Scroll>
        </nav>

        <div className="account">
          <span>{user.name}</span>
          <button className="icon" aria-label="Log out" title="Log out" onClick={logOut}><LogOut /></button>
        </div>
      </aside>

      <main key={pathname}>
        <Outlet />
      </main>
    </div>
  );
}
