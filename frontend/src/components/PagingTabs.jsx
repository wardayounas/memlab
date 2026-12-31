import { NavLink } from 'react-router-dom';

export default function PagingTabs() {
  return (
    <nav className="tabs" aria-label="Paging">
      <NavLink to="/paging" end>Address translation</NavLink>
      <NavLink to="/paging/replacement">Page replacement</NavLink>
    </nav>
  );
}
