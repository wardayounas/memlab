import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../utils/auth.jsx';
import Logo from './Logo.jsx';

export default function Layout() {
  const { user, logOut } = useAuth();

  return (
    <>
      <header className="topbar">
        <Logo />
        <nav aria-label="Main">
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/allocation">Allocation</NavLink>
          <NavLink to="/paging">Paging</NavLink>
        </nav>
        <div className="account">
          <span>{user.name}</span>
          <button className="link" onClick={logOut}>Log out</button>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
