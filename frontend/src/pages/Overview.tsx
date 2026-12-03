import {
  Activity,
  CalendarDays,
  CheckCheck,
  ChevronRight,
  Flag,
  FolderKanban,
  TriangleAlert,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Avatar, Badge, Empty, Panel, Progress } from '../components/ui';
import { compactMoney, date, load, number, projectPlanned } from '../lib/metrics';
import type { Project, Workspace } from '../lib/types';
export function ProjectTable({
  projects,
  open,
}: {
  projects: Project[];
  open: (p: Project) => void;
}) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Proyecto</th>
            <th>Responsable</th>
            <th>Estado</th>
            <th>Avance real</th>
            <th>Fecha de fin</th>
            <th>Presupuesto</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {projects.map((p) => (
            <tr key={p.id}>
              <td>
                <button className="project-name" onClick={() => open(p)}>
                  <span className={'project-symbol tone-' + (p.id % 4)}>{p.name.slice(0, 1)}</span>
                  <span>
                    {p.name}
                    <small>
                      {p.code} · {p.department}
                    </small>
                  </span>
                </button>
              </td>
              <td>
                <span className="person">
                  <Avatar name={p.owner} small />
                  {p.owner}
                </span>
              </td>
              <td>
                <Badge value={p.status} />
              </td>
              <td>
                <Progress value={Number(p.progress)} />
              </td>
              <td>{date(p.end_date)}</td>
              <td>{compactMoney(Number(p.budget))}</td>
              <td>
                <button
                  className="icon-button"
                  aria-label={'Abrir ' + p.name}
                  onClick={() => open(p)}
                >
                  <ChevronRight size={17} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {projects.length === 0 && <Empty />}
    </div>
  );
}
export function Overview({
  w,
  projects,
  open,
}: {
  w: Workspace;
  projects: Project[];
  open: (p: Project) => void;
}) {
  const ids = new Set(projects.map((p) => p.id));
  const milestones = w.milestones.filter((m) => ids.has(m.project_id));
  const upcoming = milestones
    .filter((m) => !m.completed)
    .sort((a, b) => a.due_date.localeCompare(b.due_date))
    .slice(0, 3);
  const total = projects.length;
  const active = projects.filter((p) => ['EN_CURSO', 'EN_RIESGO'].includes(p.status)).length;
  const finished = projects.filter((p) => p.status === 'FINALIZADO').length;
  const budget = projects.reduce((s, p) => s + Number(p.budget), 0),
    spent = projects.reduce((s, p) => s + Number(p.spent), 0);
  const actual = total ? projects.reduce((s, p) => s + Number(p.progress), 0) / total : 0;
  const plan = total ? projects.reduce((s, p) => s + projectPlanned(p, w), 0) / total : 0;
  const distribution = [
    {
      name: 'En curso',
      value: projects.filter((p) => p.status === 'EN_CURSO').length,
      color: '#245864',
    },
    {
      name: 'En riesgo',
      value: projects.filter((p) => p.status === 'EN_RIESGO').length,
      color: '#d8a660',
    },
    {
      name: 'Planificados',
      value: projects.filter((p) => p.status === 'PLANIFICADO').length,
      color: '#a6bac4',
    },
    { name: 'Finalizados', value: finished, color: '#739b8d' },
    {
      name: 'Pausados',
      value: projects.filter((p) => p.status === 'PAUSADO').length,
      color: '#b9bdc2',
    },
  ].filter((d) => d.value);
  const curve = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(w.today + 'T12:00:00');
    d.setDate(d.getDate() - 42 + i * 7);
    const asOf = d.toISOString().slice(0, 10);
    return {
      name: d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }),
      plan: Math.round(
        total ? projects.reduce((s, p) => s + projectPlanned(p, w, asOf), 0) / total : 0,
      ),
    };
  });
  const over = w.resources.filter(
    (r) =>
      load(
        w.assignments.filter((a) => ids.has(a.project_id)),
        r.id,
        w.today,
      ) > Number(r.weekly_capacity),
  ).length;
  return (
    <>
      <div className="kpi-grid">
        {[
          {
            label: 'Proyectos activos',
            value: String(active).padStart(2, '0'),
            note: `${total} proyectos en el portafolio`,
            icon: FolderKanban,
            tag: 'En ejecución',
          },
          {
            label: 'Avance del portafolio',
            value: number(actual) + ' %',
            note: `${number(plan)} % planificado`,
            icon: Activity,
            tag: `${number(actual - plan, 1)} pp`,
          },
          {
            label: 'Hitos completados',
            value: `${milestones.filter((m) => m.completed).length}/${milestones.length}`,
            note: `${milestones.filter((m) => !m.completed && m.due_date < w.today).length} hitos fuera de plazo`,
            icon: Flag,
            tag: 'Seguimiento',
          },
          {
            label: 'Presupuesto ejecutado',
            value: compactMoney(spent),
            note: `de ${compactMoney(budget)} aprobados`,
            icon: Wallet,
            tag: `${number(budget ? (spent / budget) * 100 : 0)} %`,
          },
        ].map((k) => (
          <section className="kpi" key={k.label}>
            <div className="kpi-top">
              <span>{k.label}</span>
              <k.icon size={18} />
            </div>
            <strong>{k.value}</strong>
            <div className="kpi-bottom">
              <span>{k.note}</span>
              <small>{k.tag}</small>
            </div>
          </section>
        ))}
      </div>
      <div className="dashboard-grid">
        <Panel
          title="El plan y la realidad, en perspectiva"
          eyebrow="EVOLUCIÓN DEL PORTAFOLIO"
          className="evolution"
          action={<span className="subtle">Últimas 6 semanas</span>}
        >
          <div className="chart-summary">
            <strong>
              {number(plan)}
              <small>%</small>
            </strong>
            <span>
              avance de la línea base
              <br />
              <b>{number(actual)} % de avance real actual</b>
            </span>
            <div className="chart-legend">
              <i />
              Planificado <i className="outline" />
              Real actual
            </div>
          </div>
          <div className="area-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={curve} margin={{ top: 10, right: 14, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#689eaa" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#689eaa" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 5" />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: 'var(--muted)' }}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => v + '%'}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--muted)' }}
                />
                <Tooltip
                  formatter={(v) => [v + ' %', 'Planificado']}
                  contentStyle={{
                    background: 'var(--surface)',
                    border: '1px solid var(--line)',
                    borderRadius: 8,
                  }}
                />
                <ReferenceLine y={actual} stroke="#638c97" strokeDasharray="4 5" />
                <Area
                  isAnimationActive={false}
                  type="monotone"
                  dataKey="plan"
                  stroke="#447b88"
                  strokeWidth={2.5}
                  fill="url(#area)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-foot">
            <span className="live-dot" /> Planificación calculada sobre la última línea base de cada
            proyecto
          </div>
        </Panel>
        <Panel title="Estado del portafolio" eyebrow="DISTRIBUCIÓN" className="distribution">
          <div className="donut">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  isAnimationActive={false}
                  data={distribution}
                  innerRadius={66}
                  outerRadius={83}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {distribution.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-label">
              <strong>{String(total).padStart(2, '0')}</strong>
              <span>proyectos</span>
            </div>
          </div>
          <div className="distribution-legend">
            {distribution.map((d) => (
              <div key={d.name}>
                <i style={{ background: d.color }} />
                {d.name}
                <b>{String(d.value).padStart(2, '0')}</b>
              </div>
            ))}
          </div>
        </Panel>
        <Panel
          title="En el horizonte"
          eyebrow="PRÓXIMOS HITOS"
          className="horizon"
          action={<CalendarDays size={18} />}
        >
          <div className="milestone-list">
            {upcoming.map((m) => (
              <button key={m.id} onClick={() => open(projects.find((p) => p.id === m.project_id)!)}>
                <div className={'date-box ' + (m.due_date < w.today ? 'late' : '')}>
                  <strong>{m.due_date.slice(8)}</strong>
                  <span>
                    {new Date(m.due_date + 'T12:00:00').toLocaleDateString('es-ES', {
                      month: 'short',
                    })}
                  </span>
                </div>
                <div>
                  <b>{m.name}</b>
                  <small>{m.project.split(' · ')[0]}</small>
                  <span className="subtle">{date(m.due_date)}</span>
                </div>
              </button>
            ))}
            {upcoming.length === 0 && <Empty text="Todos los hitos están completados." />}
          </div>
          <Link className="panel-link" to="/hitos">
            Ver todos los hitos <ChevronRight size={15} />
          </Link>
        </Panel>
        <Panel
          title="Proyectos en seguimiento"
          className="project-panel"
          action={
            <Link className="text-button" to="/proyectos">
              Ver proyectos <ChevronRight size={16} />
            </Link>
          }
        >
          <ProjectTable projects={projects.slice(0, 4)} open={open} />
        </Panel>
        <section className="insight">
          <span className="insight-icon">
            <TriangleAlert size={20} />
          </span>
          <div>
            <h3>La capacidad también marca el ritmo.</h3>
            <p>
              {over
                ? `${over} recurso con una carga superior a su capacidad semanal.`
                : 'La carga actual se encuentra dentro de la capacidad disponible.'}{' '}
              Revisa las asignaciones antes del próximo ciclo.
            </p>
          </div>
          <Link to="/recursos" className="button secondary">
            Revisar capacidad
          </Link>
          <CheckCheck className="insight-watermark" size={110} />
        </section>
      </div>
    </>
  );
}
