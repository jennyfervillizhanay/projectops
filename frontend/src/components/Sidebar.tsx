import { ChevronDown, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { labels } from '../lib/metrics';
import { nav } from '../lib/navigation';
import type { Workspace } from '../lib/types';
import { Avatar } from './ui';
export function Sidebar({
  mobile,
  w,
  collapsed,
  toggleCollapsed,
  closed,
  setClosed,
}: {
  mobile: boolean;
  w: Workspace;
  collapsed: boolean;
  toggleCollapsed: () => void;
  closed: string[];
  setClosed: (groups: string[]) => void;
}) {
  const groups = [...new Set(nav.map((n) => n.group))];
  return (
    <aside className={'sidebar ' + (mobile ? 'mobile-open' : '') + (collapsed ? ' collapsed' : '')}>
      <div className="brand-row">
        <Link className="brand" to="/">
          <img src="/symbol.svg" alt="Isotipo ProjectOps" />
          <span>ProjectOps</span>
        </Link>
        <button
          className="icon-button collapse-button"
          aria-label={collapsed ? 'Expandir navegación' : 'Contraer navegación'}
          title={collapsed ? 'Expandir navegación' : 'Contraer navegación'}
          onClick={toggleCollapsed}
        >
          {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
        </button>
      </div>
      <nav aria-label="Navegación principal">
        {groups.map((group) => (
          <section className="nav-group" key={group}>
            <button
              className="nav-caption"
              aria-expanded={!closed.includes(group)}
              onClick={() =>
                setClosed(
                  closed.includes(group) ? closed.filter((g) => g !== group) : [...closed, group],
                )
              }
            >
              {group}
              <ChevronDown size={12} />
            </button>
            {(!closed.includes(group) || collapsed) &&
              nav
                .filter((n) => n.group === group)
                .map((n) => (
                  <NavLink
                    key={n.path}
                    to={n.path}
                    end={n.path === '/'}
                    title={collapsed ? n.label : undefined}
                  >
                    <n.icon size={18} />
                    <span>{n.label}</span>
                    {n.path === '/proyectos' && <small>{w.projects.length}</small>}
                  </NavLink>
                ))}
          </section>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="user-profile">
          <Avatar
            name={w.me.name}
            photo={w.me.has_photo ? `/api/profile/photo?v=${w.me.photo_version}` : undefined}
          />
          <span>
            {w.me.name}
            <small>{labels[w.me.role]}</small>
          </span>
        </div>
      </div>
    </aside>
  );
}
