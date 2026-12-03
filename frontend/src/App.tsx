import {
  Bell,
  ChevronRight,
  Download,
  Flag,
  Menu,
  Moon,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { Editor, type FormKind } from './components/Forms';
import { ProjectDetail } from './components/ProjectDetail';
import { Sidebar } from './components/Sidebar';
import { Avatar, Modal } from './components/ui';
import { api, ApiError } from './lib/api';
import { csv, date, labels } from './lib/metrics';
import { nav } from './lib/navigation';
import type { Filters, Project, Task, Workspace } from './lib/types';
import { Budget } from './pages/Budget';
import { Login } from './pages/Login';
import { Milestones } from './pages/Milestones';
import { Overview } from './pages/Overview';
import { Planning } from './pages/Planning';
import { Portfolio } from './pages/Portfolio';
import { Projects } from './pages/Projects';
import { Reports } from './pages/Reports';
import { Resources } from './pages/Resources';
import { Settings as SettingsPage } from './pages/Settings';
const emptyFilters: Filters = {
  search: '',
  owner: '',
  department: '',
  project: '',
  priority: '',
  status: '',
  from: '',
  to: '',
};
function Shell() {
  const [w, setW] = useState<Workspace>(),
    [loading, setLoading] = useState(true),
    [loggedOut, setLoggedOut] = useState(false),
    [error, setError] = useState(''),
    [toast, setToast] = useState(''),
    [filters, setFilters] = useState<Filters>(emptyFilters),
    [showFilters, setShowFilters] = useState(false),
    [notifications, setNotifications] = useState(false),
    [mobile, setMobile] = useState(false),
    [detailId, setDetailId] = useState<number>(),
    [editor, setEditor] = useState<{ kind: FormKind; project?: Project; task?: Task }>(),
    [theme, setTheme] = useState(localStorage.getItem('projectops-theme') || 'light');
  const location = useLocation();
  const refresh = useCallback(async () => {
    try {
      setW(await api<Workspace>('/workspace'));
      setLoggedOut(false);
      setError('');
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setLoggedOut(true);
      else setError('No se puede conectar con el servidor. Comprueba que la API está disponible.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('projectops-theme', theme);
  }, [theme]);
  useEffect(() => {
    setFilters(emptyFilters);
    setMobile(false);
  }, [location.pathname]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);
  async function save(path: string, method: string, body?: unknown) {
    try {
      await api(path, method, body);
      await refresh();
      setToast('Cambios guardados correctamente.');
    } catch (e) {
      if (!editor) setError((e as Error).message);
      throw e;
    }
  }
  const safeSave = async (path: string, method: string, body?: unknown) => {
    try {
      await save(path, method, body);
    } catch {
      /* El mensaje se muestra en la vista. */
    }
  };
  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));
  if (loading)
    return (
      <div className="loading">
        <img src="/symbol.svg" alt="ProjectOps" />
        <p>Preparando tu espacio de trabajo…</p>
      </div>
    );
  if (loggedOut) return <Login onLogin={() => void refresh()} />;
  if (!w)
    return (
      <div className="loading">
        <p>{error}</p>
        <button className="button primary" onClick={() => void refresh()}>
          Reintentar
        </button>
      </div>
    );
  const current = nav.find((n) => n.path === location.pathname);
  const title = current?.label || 'Configuración';
  const canWrite = w.me.role !== 'VIEWER';
  const projects = w.projects.filter(
    (p) =>
      (!filters.search ||
        (p.name + ' ' + p.code + ' ' + p.description)
          .toLowerCase()
          .includes(filters.search.toLowerCase())) &&
      (!filters.owner || p.owner_id === Number(filters.owner)) &&
      (!filters.department || p.department_id === Number(filters.department)) &&
      (!filters.project || p.id === Number(filters.project)) &&
      (!filters.priority || p.priority === filters.priority) &&
      (!filters.status || p.status === filters.status) &&
      (!filters.from || p.end_date >= filters.from) &&
      (!filters.to || p.start_date <= filters.to),
  );
  const create = (kind: FormKind, p?: Project) => setEditor({ kind, project: p });
  const open = (p: Project) => setDetailId(p.id);
  const editTask = (task: Task) => {
    if (canWrite)
      setEditor({ kind: 'task', task, project: w.projects.find((p) => p.id === task.project_id) });
  };
  const props = { w, projects, open, create, save: safeSave, canWrite };
  const detail = w.projects.find((p) => p.id === detailId);
  const warnings = w.milestones.filter((m) => !m.completed && m.due_date < w.today);
  const intro: Record<string, string> = {
    '/': 'La perspectiva que necesitas para decidir mejor.',
    '/portafolio': 'Conecta la estrategia con las iniciativas que la hacen posible.',
    '/proyectos': 'Del primer alcance a la entrega final.',
    '/planificacion': 'Coordina actividades, dependencias y compromisos.',
    '/recursos': 'El equipo adecuado, con la capacidad adecuada.',
    '/hitos': 'Cada compromiso tiene una fecha y un responsable.',
    '/presupuesto': 'Controla la inversión y anticipa las desviaciones.',
    '/informes': 'Una lectura compartida del avance y los resultados.',
    '/configuracion': 'Personas, permisos y preferencias de tu espacio.',
  };
  return (
    <div className="app-shell">
      <Sidebar
        mobile={mobile}
        w={w}
        onNotifications={() => setNotifications(true)}
        onLogout={() =>
          void api('/logout', 'POST').then(() => {
            setW(undefined);
            setLoggedOut(true);
          })
        }
      />
      {mobile && (
        <button
          className="sidebar-backdrop"
          aria-label="Cerrar navegación"
          onClick={() => setMobile(false)}
        />
      )}
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="icon-button mobile-menu"
              onClick={() => setMobile(true)}
              aria-label="Abrir navegación"
            >
              <Menu size={20} />
            </button>
            <span>Espacio de trabajo</span>
            <ChevronRight size={14} />
            <b>{title}</b>
          </div>
          <div className="topbar-actions">
            <div className="today-label">{date(w.today)}</div>
            <button className="icon-button" aria-label="Cambiar tema" onClick={toggleTheme}>
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button
              className="icon-button notification-button"
              aria-label="Notificaciones"
              onClick={() => setNotifications(true)}
            >
              <Bell size={19} />
              {warnings.length > 0 && <i />}
            </button>
            <span className="topbar-divider" />
            <Avatar name={w.me.name} small />
          </div>
        </header>
        <main>
          <div className="page-heading">
            <div>
              <div className="eyebrow">PROJECTOPS / OFICINA DE PROYECTOS</div>
              <h1>
                {title}
                <span className="heading-dot">.</span>
              </h1>
              <p>{intro[location.pathname] || intro['/']}</p>
            </div>
            <div className="actions">
              <button
                className="button secondary"
                onClick={() =>
                  csv('portafolio', [
                    ['Código', 'Proyecto', 'Estado', 'Responsable', 'Avance %', 'Presupuesto EUR'],
                    ...projects.map((p) => [
                      p.code,
                      p.name,
                      labels[p.status],
                      p.owner,
                      p.progress,
                      p.budget,
                    ]),
                  ])
                }
              >
                <Download size={16} />
                Exportar
              </button>
              {canWrite && (
                <button className="button primary" onClick={() => create('project')}>
                  <Plus size={18} />
                  Nuevo proyecto
                </button>
              )}
            </div>
          </div>
          {location.pathname !== '/configuracion' && (
            <>
              <div className="filterbar">
                <div className="search-field">
                  <Search size={17} />
                  <input
                    aria-label="Buscar proyectos"
                    placeholder="Buscar por proyecto, código o palabra clave…"
                    value={filters.search}
                    onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  />
                  {filters.search && (
                    <button
                      aria-label="Borrar búsqueda"
                      className="icon-button"
                      onClick={() => setFilters({ ...filters, search: '' })}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
                <div className="quick-filters">
                  <select
                    aria-label="Filtrar estado"
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                  >
                    <option value="">Todos los estados</option>
                    {['PLANIFICADO', 'EN_CURSO', 'EN_RIESGO', 'PAUSADO', 'FINALIZADO'].map((s) => (
                      <option key={s} value={s}>
                        {labels[s]}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filtrar responsable"
                    value={filters.owner}
                    onChange={(e) => setFilters({ ...filters, owner: e.target.value })}
                  >
                    <option value="">Todos los responsables</option>
                    {w.users
                      .filter((u) => w.projects.some((p) => p.owner_id === u.id))
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                  </select>
                  <button
                    aria-label="Filtros"
                    className={'button secondary ' + (showFilters ? 'filter-active' : '')}
                    onClick={() => setShowFilters(!showFilters)}
                  >
                    <SlidersHorizontal size={16} />
                    Filtros
                    {Object.values(filters).filter(Boolean).length > 0 && (
                      <span className="filter-count">
                        {Object.values(filters).filter(Boolean).length}
                      </span>
                    )}
                  </button>
                </div>
              </div>
              {showFilters && (
                <div className="advanced-filters">
                  <label>
                    Departamento
                    <select
                      value={filters.department}
                      onChange={(e) => setFilters({ ...filters, department: e.target.value })}
                    >
                      <option value="">Todos</option>
                      {w.departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Proyecto
                    <select
                      value={filters.project}
                      onChange={(e) => setFilters({ ...filters, project: e.target.value })}
                    >
                      <option value="">Todos</option>
                      {w.projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Prioridad
                    <select
                      value={filters.priority}
                      onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
                    >
                      <option value="">Todas</option>
                      {['ALTA', 'MEDIA', 'BAJA'].map((s) => (
                        <option key={s} value={s}>
                          {labels[s]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Periodo desde
                    <input
                      type="date"
                      value={filters.from}
                      onChange={(e) => setFilters({ ...filters, from: e.target.value })}
                    />
                  </label>
                  <label>
                    Hasta
                    <input
                      type="date"
                      value={filters.to}
                      onChange={(e) => setFilters({ ...filters, to: e.target.value })}
                    />
                  </label>
                  <button className="text-button" onClick={() => setFilters(emptyFilters)}>
                    Limpiar
                  </button>
                </div>
              )}
            </>
          )}
          {error && (
            <div className="error global-error" role="alert">
              {error}
              <button
                className="icon-button"
                aria-label="Cerrar aviso"
                onClick={() => setError('')}
              >
                <X size={16} />
              </button>
            </div>
          )}
          <Routes>
            <Route path="/" element={<Overview w={w} projects={projects} open={open} />} />
            <Route path="/portafolio" element={<Portfolio {...props} />} />
            <Route path="/proyectos" element={<Projects {...props} />} />
            <Route
              path="/planificacion"
              element={
                <Planning
                  w={w}
                  projects={projects}
                  edit={editTask}
                  create={() => create('task')}
                  depend={() => create('dependency')}
                  save={safeSave}
                  canWrite={canWrite}
                />
              }
            />
            <Route path="/recursos" element={<Resources {...props} />} />
            <Route path="/hitos" element={<Milestones {...props} />} />
            <Route path="/presupuesto" element={<Budget {...props} />} />
            <Route path="/informes" element={<Reports {...props} />} />
            <Route
              path="/configuracion"
              element={<SettingsPage w={w} theme={theme} toggleTheme={toggleTheme} />}
            />
            <Route
              path="*"
              element={
                <div className="empty">
                  <h2>Esta página no existe</h2>
                  <Link to="/">Volver a la vista general</Link>
                </div>
              }
            />
          </Routes>
          <footer className="page-footer">
            <span>
              ProjectOps <span>·</span> Un punto de vista compartido.
            </span>
            <button
              className="text-button"
              onClick={() => void refresh().then(() => setToast('Datos actualizados.'))}
            >
              <RefreshCw size={13} />
              Actualizar datos
            </button>
          </footer>
        </main>
      </div>
      {detail && !editor && (
        <ProjectDetail
          p={detail}
          w={w}
          onClose={() => setDetailId(undefined)}
          create={create}
          editTask={editTask}
          save={safeSave}
        />
      )}
      {editor && <Editor {...editor} w={w} onClose={() => setEditor(undefined)} onSave={save} />}
      {notifications && (
        <Modal title="Centro de seguimiento" onClose={() => setNotifications(false)}>
          <div className="notification-content">
            <p>Oficina de proyectos · Portafolio sintético</p>
            {warnings.map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  setNotifications(false);
                  setDetailId(m.project_id);
                }}
              >
                <Flag size={18} />
                <span>
                  <b>Hito vencido: {m.name}</b>
                  <small>
                    {m.project} · {date(m.due_date)}
                  </small>
                </span>
              </button>
            ))}
            {!warnings.length && <p>Sin hitos vencidos. Tu seguimiento está al día.</p>}
            <p className="form-hint">Este centro muestra alertas de la planificación actual.</p>
          </div>
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  );
}
