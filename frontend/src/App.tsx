import {
  Bell,
  ChevronDown,
  ChevronRight,
  Flag,
  HelpCircle,
  Menu,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ActionMenu } from './components/ActionMenu';
import { ExportMenu } from './components/ExportMenu';
import { Profile } from './pages/Profile';
import { CommandPalette } from './components/CommandPalette';
import { DateField } from './components/DateField';
import { Editor, type FormKind } from './components/Forms';
import { ProjectDetail } from './components/ProjectDetail';
import { Sidebar } from './components/Sidebar';
import { TaskDrawer } from './components/TaskDrawer';
import { Avatar, Modal } from './components/ui';
import { useTheme } from './hooks/useTheme';
import { api, ApiError } from './lib/api';
import { date, labels } from './lib/metrics';
import { nav } from './lib/navigation';
import type { Filters, Preferences, Project, Task, Workspace } from './lib/types';
import { Budget } from './pages/Budget';
import { Calendar } from './pages/Calendar';
import { Governance } from './pages/Governance';
import { Login } from './pages/Login';
import { Milestones } from './pages/Milestones';
import { Overview } from './pages/Overview';
import { Planning } from './pages/Planning';
import { Portfolio } from './pages/Portfolio';
import { Projects } from './pages/Projects';
import { ProjectWorkspace } from './pages/ProjectWorkspace';
import { Reports } from './pages/Reports';
import { Resources } from './pages/Resources';
import { Settings as SettingsPage } from './pages/Settings';
import { Tasks } from './pages/Tasks';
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
    [commands, setCommands] = useState(false),
    [help, setHelp] = useState(false),
    [readTask, setReadTask] = useState<number>(),
    [collapsed, setCollapsed] = useState(
      localStorage.getItem('projectops-sidebar') === 'collapsed',
    );
  const [calendarRange, setCalendarRange] = useState<{ from: string; to: string }>();
  const { setPreference } = useTheme();
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommands((old) => !old);
      }
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);
  const location = useLocation();
  const navigate = useNavigate();
  const refresh = useCallback(async () => {
    try {
      const next = await api<Workspace>('/workspace');
      setW(next);
      setPreference(next.preferences.theme);
      setCollapsed(next.preferences.nav_collapsed);
      setLoggedOut(false);
      setError('');
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setLoggedOut(true);
      else setError('No se puede conectar con el servidor. Comprueba que la API está disponible.');
    } finally {
      setLoading(false);
    }
  }, [setPreference]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  useEffect(() => {
    setFilters({
      ...emptyFilters,
      recordStatus: ['/control', '/decisiones', '/riesgos', '/comites'].includes(location.pathname)
        ? 'ABIERTO'
        : '',
    });
    setMobile(false);
  }, [location.pathname]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    const expired = () => {
      setW(undefined);
      setLoggedOut(true);
    };
    window.addEventListener('projectops-session-expired', expired);
    return () => window.removeEventListener('projectops-session-expired', expired);
  }, []);
  async function updatePreferences(patch: Partial<Preferences>) {
    if (!w) return;
    const next = { ...w.preferences, ...patch };
    await api('/profile/preferences', 'PUT', {
      theme: next.theme,
      navCollapsed: next.nav_collapsed,
      navGroups: next.nav_groups,
      milestoneAlerts: next.milestone_alerts,
      changeAlerts: next.change_alerts,
    });
    setW({ ...w, preferences: next });
    setPreference(next.theme);
    setCollapsed(next.nav_collapsed);
  }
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
  if (loading)
    return (
      <div className="loading">
        <img src="/symbol.svg" alt="ProjectOps" />
        <div className="skeleton-shell" role="status" aria-label="Cargando espacio de trabajo">
          {Array.from({ length: 5 }, (_, i) => (
            <div className="skeleton" key={i} />
          ))}
        </div>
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
  const title =
    (location.pathname === '/perfil' ? 'Mi perfil' : current?.label) ||
    (location.pathname.startsWith('/proyectos/') ? 'Espacio del proyecto' : 'Configuración');
  const canWrite = w.me.role !== 'VIEWER';
  const taskPage = location.pathname === '/tareas';
  const personalPage = ['/perfil', '/configuracion'].includes(location.pathname);
  const projects = w.projects.filter(
    (p) =>
      (taskPage ||
        !filters.search ||
        (p.name + ' ' + p.code + ' ' + p.description)
          .toLowerCase()
          .includes(filters.search.toLowerCase())) &&
      (taskPage || !filters.owner || p.owner_id === Number(filters.owner)) &&
      (!filters.department || p.department_id === Number(filters.department)) &&
      (!filters.project || p.id === Number(filters.project)) &&
      (taskPage || !filters.priority || p.priority === filters.priority) &&
      (taskPage || !filters.status || p.status === filters.status) &&
      (taskPage || !filters.from || p.end_date >= filters.from) &&
      (taskPage || !filters.to || p.start_date <= filters.to),
  );
  const create = (kind: FormKind, p?: Project) => setEditor({ kind, project: p });
  const open = (p: Project) => setDetailId(p.id);
  const editTask = (task: Task) => {
    if (!canWrite) {
      setReadTask(task.id);
      return;
    }
    if (canWrite)
      setEditor({ kind: 'task', task, project: w.projects.find((p) => p.id === task.project_id) });
  };
  const props = {
    w,
    projects,
    open,
    create,
    save: safeSave,
    persist: save,
    canWrite,
    recordStatus: filters.recordStatus,
    setRecordStatus: (recordStatus: string) => setFilters({ ...filters, recordStatus }),
  };
  const detail = w.projects.find((p) => p.id === detailId);
  const warnings = w.preferences.milestone_alerts
    ? w.milestones.filter((m) => !m.completed && m.due_date < w.today)
    : [];
  const pendingChanges = w.preferences.change_alerts
    ? w.changes.filter((c) => c.status === 'PENDIENTE')
    : [];
  const intro: Record<string, string> = {
    '/': 'Estado del portafolio, compromisos y próximos pasos.',
    '/portafolio': 'Prioridad, salud y planificación de las iniciativas.',
    '/proyectos': 'Registro de proyectos y espacios de trabajo.',
    '/planificacion': 'Coordina actividades, dependencias y compromisos.',
    '/recursos': 'Capacidad, compromiso y disponibilidad por periodo.',
    '/hitos': 'Entregables, fechas objetivo y aceptación.',
    '/presupuesto': 'Controla la inversión y anticipa las desviaciones.',
    '/informes': 'Una lectura compartida del avance y los resultados.',
    '/tareas': 'Tablero de tareas, responsables y dependencias.',
    '/calendario': 'Actividades, hitos y compromisos de gobernanza.',
    '/cambios': 'Solicitudes, impactos y resoluciones.',
    '/control': 'Desviaciones, compromisos y próximas acciones.',
    '/riesgos': 'Registro de riesgos y bloqueos vinculados a proyectos.',
    '/decisiones': 'Contexto, alternativas y decisiones del proyecto.',
    '/comites': 'Agenda de seguimiento y revisiones.',
    '/favoritos': 'Tus proyectos guardados para acceso rápido.',
    '/configuracion': 'Preferencias personales y administración del espacio.',
    '/perfil': 'Tus datos personales y la seguridad de tu cuenta.',
  };
  return (
    <div className={'app-shell ' + (collapsed ? 'sidebar-collapsed' : '')}>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <Sidebar
        mobile={mobile}
        w={w}
        collapsed={collapsed}
        closed={JSON.parse(w.preferences.nav_groups)}
        setClosed={(groups) =>
          void updatePreferences({ nav_groups: JSON.stringify(groups) }).catch((e) =>
            setError(e.message),
          )
        }
        toggleCollapsed={() =>
          void updatePreferences({ nav_collapsed: !collapsed }).catch((e) => setError(e.message))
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
          <button
            className="icon-button mobile-menu"
            onClick={() => setMobile(true)}
            aria-label="Abrir navegación"
          >
            <Menu size={20} />
          </button>
          <button className="global-search" onClick={() => setCommands(true)}>
            <Search size={19} />
            <span>Buscar proyectos, tareas, hitos o personas…</span>
            <kbd>⌘ K</kbd>
          </button>
          <div className="topbar-actions">
            <button
              className="icon-button"
              title="Ayuda"
              aria-label="Ayuda"
              onClick={() => setHelp(true)}
            >
              <HelpCircle size={20} />
            </button>
            <button
              className="icon-button notification-button"
              aria-label="Notificaciones"
              onClick={() => setNotifications(true)}
            >
              <Bell size={19} />
              {warnings.length + pendingChanges.length > 0 && <i />}
            </button>
            <span className="topbar-divider" />
            <ActionMenu
              label="Menú de usuario"
              className="profile-trigger"
              trigger={
                <>
                  <Avatar
                    name={w.me.name}
                    photo={
                      w.me.has_photo ? `/api/profile/photo?v=${w.me.photo_version}` : undefined
                    }
                  />
                  <span>
                    {w.me.name}
                    <small>{labels[w.me.role]}</small>
                  </span>
                  <ChevronDown size={16} />
                </>
              }
            >
              <Link to="/perfil">Mi perfil</Link>
              <Link to="/configuracion">Configuración</Link>
              <button
                onClick={() =>
                  void api('/logout', 'POST').then(() => {
                    setW(undefined);
                    setLoggedOut(true);
                  })
                }
              >
                Cerrar sesión
              </button>
            </ActionMenu>
          </div>
        </header>
        <main id="contenido">
          <div className="breadcrumb">
            <Link to="/">Espacio de trabajo</Link>
            <ChevronRight size={13} />
            <span>{title}</span>
          </div>
          {!location.pathname.startsWith('/proyectos/') && (
            <div className="page-heading">
              <div>
                <h1>
                  {title}
                  <span className="heading-dot">.</span>
                </h1>
                <p>{intro[location.pathname] || intro['/']}</p>
              </div>
              <div className="actions">
                {location.pathname === '/' && (
                  <button
                    className="button secondary"
                    aria-label="Filtros de vista general"
                    onClick={() => setShowFilters((v) => !v)}
                  >
                    <SlidersHorizontal size={16} />
                    Filtros
                  </button>
                )}
                {!personalPage && (
                  <ExportMenu
                    w={w}
                    projects={
                      location.pathname === '/favoritos'
                        ? projects.filter((p) => w.favorites.some((f) => f.project_id === p.id))
                        : projects
                    }
                    filters={
                      location.pathname === '/calendario' && calendarRange
                        ? { ...filters, ...calendarRange }
                        : filters
                    }
                    path={location.pathname}
                    title={title}
                    recordStatus={filters.recordStatus}
                  />
                )}
                {!personalPage && canWrite && (
                  <button className="button primary" onClick={() => create('project')}>
                    <Plus size={18} />
                    Nuevo proyecto
                  </button>
                )}
              </div>
            </div>
          )}
          {!location.pathname.startsWith('/proyectos/') &&
            !personalPage &&
            (location.pathname !== '/' || showFilters) && (
              <>
                <div className="filterbar">
                  <div className="search-field">
                    <Search size={17} />
                    <input
                      aria-label={taskPage ? 'Buscar tareas' : 'Buscar proyectos'}
                      placeholder={
                        taskPage
                          ? 'Buscar tareas, proyectos o responsables…'
                          : 'Buscar por proyecto, código o palabra clave…'
                      }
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
                      {(taskPage
                        ? ['PENDIENTE', 'EN_EJECUCION', 'EN_REVISION', 'BLOQUEADO', 'COMPLETADO']
                        : ['PLANIFICADO', 'EN_CURSO', 'EN_RIESGO', 'PAUSADO', 'FINALIZADO']
                      ).map((s) => (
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
                        .filter((u) =>
                          taskPage
                            ? w.tasks.some((t) => t.owner_id === u.id)
                            : w.projects.some((p) => p.owner_id === u.id),
                        )
                        .map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name}
                          </option>
                        ))}
                    </select>
                    <button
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
                      <DateField
                        label="Periodo desde"
                        value={filters.from}
                        onValueChange={(value) => setFilters({ ...filters, from: value })}
                      />
                    </label>
                    <label>
                      Hasta
                      <DateField
                        label="Periodo hasta"
                        value={filters.to}
                        onValueChange={(value) => setFilters({ ...filters, to: value })}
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
            <Route
              path="/perfil"
              element={
                <Profile
                  w={w}
                  refresh={refresh}
                  onPasswordChanged={() => {
                    navigate('/');
                    setW(undefined);
                    setLoggedOut(true);
                  }}
                />
              }
            />
            <Route path="/" element={<Overview w={w} projects={projects} open={open} />} />
            <Route path="/portafolio" element={<Portfolio {...props} />} />
            <Route path="/proyectos" element={<Projects {...props} />} />
            <Route
              path="/proyectos/:id"
              element={<ProjectWorkspace {...props} editTask={editTask} />}
            />
            <Route
              path="/tareas"
              element={
                <Tasks {...props} filters={filters} setFilters={setFilters} edit={editTask} />
              }
            />
            <Route
              path="/calendario"
              element={<Calendar {...props} onRangeChange={setCalendarRange} />}
            />
            <Route
              path="/favoritos"
              element={
                <Portfolio
                  {...props}
                  projects={projects.filter((p) => w.favorites.some((f) => f.project_id === p.id))}
                />
              }
            />
            {(
              [
                ['/cambios', 'changes'],
                ['/decisiones', 'decisions'],
                ['/riesgos', 'risks'],
                ['/comites', 'committees'],
                ['/control', 'control'],
              ] as const
            ).map(([path, kind]) => (
              <Route key={path} path={path} element={<Governance {...props} kind={kind} />} />
            ))}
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
              element={<SettingsPage w={w} updatePreferences={updatePreferences} />}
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
            <span>ProjectOps</span>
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
            {pendingChanges.map((c) => (
              <Link key={c.id} to="/cambios" onClick={() => setNotifications(false)}>
                Solicitud pendiente: {c.title}
              </Link>
            ))}
            {!warnings.length && !pendingChanges.length && (
              <p>No hay avisos pendientes para tus preferencias.</p>
            )}
            <p className="form-hint">Este centro muestra alertas de la planificación actual.</p>
          </div>
        </Modal>
      )}
      {commands && (
        <CommandPalette
          w={w}
          open={open}
          task={(t) => setReadTask(t.id)}
          onClose={() => setCommands(false)}
        />
      )}
      {readTask && w.tasks.find((t) => t.id === readTask) && (
        <TaskDrawer
          task={w.tasks.find((t) => t.id === readTask)!}
          w={w}
          onClose={() => setReadTask(undefined)}
          edit={(t) => {
            setReadTask(undefined);
            editTask(t);
          }}
        />
      )}
      {help && (
        <Modal title="Guía del espacio de trabajo" onClose={() => setHelp(false)}>
          <div className="detail-content">
            <h3>Planificación y seguimiento</h3>
            <p>
              Consulta el portafolio en tarjetas, tabla, Kanban o cronograma. Abre un proyecto para
              consultar su planificación, recursos y decisiones.
            </p>
            <h3>Accesos rápidos</h3>
            <p>
              Cmd/Ctrl + K abre la búsqueda global. Tab desplaza el foco entre acciones y Escape
              cierra los paneles.
            </p>
            <h3>Permisos</h3>
            <p>
              PMO y administración gestionan el portafolio. Los jefes de proyecto modifican sus
              propios proyectos; consulta tiene acceso de lectura.
            </p>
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
