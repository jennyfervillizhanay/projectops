import { ChevronDown, LogOut, Settings } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { labels } from '../lib/metrics';
import { nav } from '../lib/navigation';
import type { Workspace } from '../lib/types';
import { Avatar } from './ui';
export function Sidebar({
  mobile,
  w,
  onNotifications,
  onLogout,
}: {
  mobile: boolean;
  w: Workspace;
  onNotifications: () => void;
  onLogout: () => void;
}) {
  return (
    <aside className={'sidebar ' + (mobile ? 'mobile-open' : '')}>
      <Link className="brand" to="/">
        <img src="/symbol.svg" alt="Isotipo ProjectOps" />
        <span>
          Project<span>Ops</span>
          <small>PROJECT & PORTFOLIO</small>
        </span>
      </Link>
      <button className="workspace-switch" onClick={onNotifications}>
        <span className="workspace-icon">P</span>
        <span>
          Oficina de proyectos<small>Espacio corporativo</small>
        </span>
        <ChevronDown size={15} />
      </button>
      <div className="nav-caption">ESPACIO DE TRABAJO</div>
      <nav>
        {nav.map((n) => (
          <NavLink key={n.path} to={n.path} end={n.path === '/'}>
            <n.icon size={19} />
            <span>{n.label}</span>
            {n.path === '/proyectos' && <small>{w.projects.length}</small>}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="workspace-health">
          <span className="live-dot" />
          <span>
            Portafolio conectado<small>Datos sintéticos de demostración</small>
          </span>
        </div>
        <NavLink className="settings-link" to="/configuracion">
          <Settings size={19} />
          Configuración
        </NavLink>
        <button className="user-profile" onClick={onLogout}>
          <Avatar name={w.me.name} />
          <span>
            {w.me.name}
            <small>{labels[w.me.role]}</small>
          </span>
          <LogOut size={17} />
        </button>
      </div>
    </aside>
  );
}
