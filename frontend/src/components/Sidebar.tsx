import { ChevronDown, LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { labels } from '../lib/metrics';
import { nav } from '../lib/navigation';
import type { Workspace } from '../lib/types';
import { Avatar } from './ui';
export function Sidebar({
  mobile,
  w,
  onLogout,
  collapsed,
  toggleCollapsed,
}: {
  mobile: boolean;
  w: Workspace;
  onLogout: () => void;
  collapsed: boolean;
  toggleCollapsed: () => void;
}) {
  const [closed, setClosed] = useState<string[]>(() =>
    JSON.parse(localStorage.getItem('projectops-nav-groups') || '[]'),
  );
  const groups = [...new Set(nav.map((n) => n.group))];
  return (
    <aside className={'sidebar ' + (mobile ? 'mobile-open' : '') + (collapsed ? ' collapsed' : '')}>
      <div className="brand-row">
        <Link className="brand" to="/">
          <img src="/symbol.svg" alt="Isotipo ProjectOps" />
          <span>
            ProjectOps<small>Gestión de proyectos y portafolios</small>
          </span>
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
      <div className="workspace-switch">
        <span className="workspace-icon">PMO</span>
        <span>
          Oficina de proyectos<small>Demostración</small>
        </span>
      </div>
      <nav>
        {groups.map((group) => (
          <section className="nav-group" key={group}>
            <button
              className="nav-caption"
              aria-expanded={!closed.includes(group)}
              onClick={() =>
                setClosed((old) => {
                  const next = old.includes(group)
                    ? old.filter((g) => g !== group)
                    : [...old, group];
                  localStorage.setItem('projectops-nav-groups', JSON.stringify(next));
                  return next;
                })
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
          <Avatar name={w.me.name} />
          <span>
            {w.me.name}
            <small>{labels[w.me.role]}</small>
          </span>
          <button
            className="icon-button"
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            onClick={onLogout}
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </aside>
  );
}
