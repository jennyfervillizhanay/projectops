import {
  Activity,
  CalendarDays,
  ChevronRight,
  Clock3,
  Flag,
  FolderKanban,
  TriangleAlert,
  UsersRound,
  Wallet,
} from 'lucide-react';

import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

import { ProjectCard } from '../components/ProjectCard';
import {
  Avatar,
  Badge,
  Empty,
  Panel,
  Progress,
} from '../components/ui';

import {
  compactMoney,
  date,
  load,
  number,
  projectPlanned,
} from '../lib/metrics';

import { health, projectTone } from '../lib/product';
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
            <th className="numeric">Presupuesto</th>
            <th />
          </tr>
        </thead>

        <tbody>
          {projects.map((p) => (
            <tr key={p.id}>
              <td>
                <button
                  className="project-name"
                  onClick={() => open(p)}
                >
                  <span
                    className={
                      'project-symbol ' + projectTone(p.id)
                    }
                  >
                    {p.name[0]}
                  </span>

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

              <td>
                {compactMoney(Number(p.budget))}
              </td>

              <td>
                <button
                  className="icon-button"
                  aria-label={'Abrir ' + p.name}
                  onClick={() => open(p)}
                >
                  <ChevronRight size={16} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {!projects.length && <Empty />}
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
  const [state, setState] = useState('all');

  const ids = new Set(
    projects.map((p) => p.id),
  );

  const milestones = w.milestones.filter(
    (m) => ids.has(m.project_id),
  );

  const pending = milestones
    .filter((m) => !m.completed)
    .sort((a, b) =>
      a.due_date.localeCompare(b.due_date),
    );

  const assigned = w.resources.reduce(
    (s, r) =>
      s +
      load(
        w.assignments.filter((a) =>
          ids.has(a.project_id),
        ),
        r.id,
        w.today,
      ),
    0,
  );

  const capacity = w.resources.reduce(
    (s, r) => s + Number(r.weekly_capacity),
    0,
  );

  const ratio = capacity
    ? (assigned / capacity) * 100
    : 0;

  const budget = projects.reduce(
    (s, p) => s + Number(p.budget),
    0,
  );

  const spent = projects.reduce(
    (s, p) => s + Number(p.spent),
    0,
  );

  const attention = projects.filter(
    (p) => health(p, w).level !== 'healthy',
  );

  const committees = w.governance.filter(
    (g) =>
      ids.has(g.project_id) &&
      g.kind === 'COMITE' &&
      g.status === 'ABIERTO',
  );

  const changes = w.changes.filter(
    (c) =>
      ids.has(c.project_id) &&
      c.status === 'PENDIENTE',
  );

  const featured = projects
    .filter(
      (p) =>
        state === 'all' ||
        (state === 'active'
          ? ['EN_CURSO', 'EN_RIESGO'].includes(
              p.status,
            )
          : state === 'closed'
            ? p.status === 'FINALIZADO'
            : p.status === 'PLANIFICADO'),
    )
    .slice(0, 3);

  const resourceChart = [
    {
      name: 'Asignado',
      value: Math.min(assigned, capacity),
      color: 'var(--capacity-donut)',
    },
    {
      name: 'Disponible',
      value: Math.max(0, capacity - assigned),
      color: 'var(--track)',
    },
  ];

  const deviationProject = [...attention].sort(
    (a, b) =>
      Number(a.progress) -
      projectPlanned(a, w) -
      (Number(b.progress) - projectPlanned(b, w)),
  )[0];

  const plannedProgress = deviationProject
    ? projectPlanned(deviationProject, w)
    : 0;

  const actualProgress = deviationProject
    ? Number(deviationProject.progress)
    : 0;

  const deviation =
    actualProgress - plannedProgress;

  const clampPercentage = (value: number) =>
    Math.min(100, Math.max(0, value));

  const kpis = [
    {
      label: 'Proyectos activos',
      value: String(
        projects.filter((p) =>
          ['EN_CURSO', 'EN_RIESGO'].includes(
            p.status,
          ),
        ).length,
      ).padStart(2, '0'),
      note: `${projects.length} iniciativas en seguimiento`,
      icon: FolderKanban,
      color: 0,
      to: '/proyectos',
    },
    {
      label: 'Hitos pendientes',
      value: String(pending.length).padStart(
        2,
        '0',
      ),
      note: `${
        pending.filter(
          (m) => m.due_date < w.today,
        ).length
      } vencidos · ${
        milestones.filter((m) => m.completed)
          .length
      } completados`,
      icon: Flag,
      color: 1,
      to: '/hitos',
    },
    {
      label: 'Presupuesto aprobado',
      value: compactMoney(budget),
      note: `${compactMoney(spent)} ejecutados`,
      icon: Wallet,
      color: 3,
      to: '/presupuesto',
    },
    {
      label: 'Capacidad asignada',
      value: number(ratio) + ' %',
      note: `${assigned} h de ${capacity} h semanales`,
      icon: UsersRound,
      color: 4,
      to: '/recursos',
    },
  ];

  return (
    <>
      <div className="kpi-grid">
        {kpis.map((k) => (
          <Link
            className={'kpi color-' + k.color}
            to={k.to}
            key={k.label}
          >
            <span className="kpi-icon">
              <k.icon size={25} />
            </span>

            <div>
              <span className="kpi-label">
                {k.label}
              </span>

              <strong>{k.value}</strong>
              <small>{k.note}</small>
            </div>
          </Link>
        ))}
      </div>

      <div className="dashboard-grid">
        <Panel
          title="Proyectos en seguimiento"
          className="featured-panel"
          action={
            <Link
              className="text-button"
              to="/portafolio"
            >
              Ver portafolio
              <ChevronRight size={16} />
            </Link>
          }
        >
          <div className="state-tabs">
            {[
              ['all', 'Todos'],
              ['active', 'En ejecución'],
              ['planned', 'Planificados'],
              ['closed', 'Cerrados'],
            ].map(([id, label]) => (
              <button
                className={
                  state === id ? 'selected' : ''
                }
                key={id}
                onClick={() => setState(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="featured-cards">
            {featured.map((p) => (
              <ProjectCard
                key={p.id}
                p={p}
                w={w}
                open={open}
              />
            ))}
          </div>

          {!featured.length && <Empty />}
        </Panel>

        <Panel
          title="Requieren atención"
          className="attention-panel"
          action={
            <Link
              className="text-button"
              to="/control"
            >
              Ver seguimiento
              <ChevronRight size={16} />
            </Link>
          }
        >
          <div className="attention-list">
            {attention.slice(0, 3).map((p) => (
              <button
                key={p.id}
                onClick={() => open(p)}
              >
                <span className="list-icon color-3">
                  <TriangleAlert size={21} />
                </span>

                <span>
                  <b>{p.name}</b>

                  <small>
                    {number(
                      Number(p.progress) -
                        projectPlanned(p, w),
                      1,
                    )}{' '}
                    pp frente al plan
                  </small>
                </span>

                <span
                  className={
                    'health ' + health(p, w).level
                  }
                >
                  {health(p, w).label}
                </span>
              </button>
            ))}

            {changes.slice(0, 1).map((c) => (
              <button
                key={'c' + c.id}
                onClick={() =>
                  open(
                    projects.find(
                      (p) => p.id === c.project_id,
                    )!,
                  )
                }
              >
                <span className="list-icon color-1">
                  <Clock3 size={21} />
                </span>

                <span>
                  <b>{c.title}</b>

                  <small>
                    Solicitud pendiente de aprobación
                  </small>
                </span>
              </button>
            ))}

            {committees.slice(0, 1).map((g) => (
              <button
                key={'g' + g.id}
                onClick={() =>
                  open(
                    projects.find(
                      (p) => p.id === g.project_id,
                    )!,
                  )
                }
              >
                <span className="list-icon color-4">
                  <CalendarDays size={20} />
                </span>

                <span>
                  <b>{g.title}</b>

                  <small>
                    {date(g.due_date)} · {g.owner}
                  </small>
                </span>
              </button>
            ))}

            {!attention.length &&
              !changes.length &&
              !committees.length && (
                <Empty text="Sin intervenciones pendientes." />
              )}

            {deviationProject && (
              <div
                style={{
                  background: 'var(--deviation-bg)',
                  borderRadius: 12,
                  padding: 14,
                  marginTop: 12,
                }}
              >
                <p
                  style={{
                    fontSize: 11,
                    color: 'var(--muted)',
                    marginBottom: 12,
                  }}
                >
                  Desviación de{' '}
                  {deviationProject.name.split(' · ')[0]}
                  {' · '}avance frente al plan
                </p>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '38px 1fr 48px',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12,
                    marginBottom: 10,
                  }}
                >
                  <span>Plan</span>

                  <div
                    style={{
                      height: 7,
                      borderRadius: 20,
                      background: 'var(--track)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${clampPercentage(
                          plannedProgress,
                        )}%`,
                        height: '100%',
                        borderRadius: 20,
                        background: 'var(--deviation-plan)',
                      }}
                    />
                  </div>

                  <b style={{ textAlign: 'right' }}>
                    {number(plannedProgress, 1)} %
                  </b>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '38px 1fr 48px',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12,
                  }}
                >
                  <span>Real</span>

                  <div
                    style={{
                      height: 7,
                      borderRadius: 20,
                      background: 'var(--track)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${clampPercentage(
                          actualProgress,
                        )}%`,
                        height: '100%',
                        borderRadius: 20,
                        background: 'var(--deviation-real)',
                      }}
                    />
                  </div>

                  <b style={{ textAlign: 'right' }}>
                    {number(actualProgress, 1)} %
                  </b>
                </div>

                <p
                  style={{
                    marginTop: 10,
                    fontSize: 11,
                    fontWeight: 600,
                    color:
                      deviation < 0
                        ? 'var(--deviation-negative)'
                        : 'var(--success)',
                  }}
                >
                  {deviation > 0 ? '+' : ''}
                  {number(deviation, 1)} pp frente al plan
                </p>
              </div>
            )}
          </div>
        </Panel>

        <Panel
          title="Próximos hitos"
          className="horizon"
          action={
            <Link
              className="text-button"
              to="/calendario"
            >
              Ver calendario
              <ChevronRight size={16} />
            </Link>
          }
        >
          <div className="compact-list">
            {pending.slice(0, 4).map((m) => (
              <button
                key={m.id}
                onClick={() =>
                  open(
                    projects.find(
                      (p) => p.id === m.project_id,
                    )!,
                  )
                }
              >
                <span
                  className={
                    'list-icon ' +
                    projectTone(m.project_id)
                  }
                >
                  <Flag size={17} />
                </span>

                <span>
                  <b>{m.name}</b>

                  <small>
                    {m.project.split(' · ')[0]}
                  </small>
                </span>

                <time>{date(m.due_date)}</time>
              </button>
            ))}

            {!pending.length && <Empty />}
          </div>
        </Panel>

        <Panel
          title="Capacidad del equipo"
          className="capacity-panel"
          action={
            <Link
              className="text-button"
              to="/recursos"
            >
              Ver detalle
              <ChevronRight size={16} />
            </Link>
          }
        >
          <div className="capacity-summary">
            <div className="capacity-donut">
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <PieChart>
                  <Pie
                    isAnimationActive={false}
                    data={resourceChart}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={58}
                    cornerRadius={7}
                    stroke="none"
                    startAngle={90}
                    endAngle={-270}
                  >
                    {resourceChart.map((d) => (
                      <Cell
                        fill={d.color}
                        key={d.name}
                      />
                    ))}
                  </Pie>

                  <Tooltip
                    contentStyle={{
                      background: 'var(--surface)',
                      border: '1px solid var(--line)',
                      borderRadius: 10,
                      color: 'var(--text)',
                      boxShadow: 'var(--shadow)',
                      fontSize: 12,
                    }}
                    itemStyle={{
                      color: 'var(--text)',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>

              <strong>
                {number(ratio)}
                <small>%</small>
              </strong>
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <b>{capacity - assigned} h</b>

              <span>disponibles por semana</span>

              <small>
                {assigned} h comprometidas
              </small>

              <div style={{ marginTop: 9 }}>
                <div
                  role="progressbar"
                  aria-label="Capacidad asignada"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={clampPercentage(ratio)}
                  style={{
                    height: 8,
                    background: 'var(--track)',
                    borderRadius: 20,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${clampPercentage(
                        ratio,
                      )}%`,
                      height: '100%',
                      borderRadius: 20,
                      background:
                        'linear-gradient(90deg, var(--capacity-start), var(--capacity-end))',
                    }}
                  />
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 8,
                    fontSize: 10,
                    color: 'var(--muted)',
                    marginTop: 5,
                  }}
                >
                  <span>0 h</span>

                  <span>
                    {assigned} / {capacity} h
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="capacity-groups">
            {w.departments
              .filter((d) =>
                w.resources.some(
                  (r) => r.department_id === d.id,
                ),
              )
              .slice(0, 3)
              .map((d, i) => {
                const resources = w.resources.filter(
                  (r) => r.department_id === d.id,
                );

                const cap = resources.reduce(
                  (s, r) =>
                    s + Number(r.weekly_capacity),
                  0,
                );

                const use = resources.reduce(
                  (s, r) =>
                    s +
                    load(
                      w.assignments.filter((a) =>
                        ids.has(a.project_id),
                      ),
                      r.id,
                      w.today,
                    ),
                  0,
                );

                const utilization = cap
                  ? (use / cap) * 100
                  : 0;

                const departmentColors = [
                  'var(--blue-ink)',
                  'var(--lavender-ink)',
                  'var(--pink-ink)',
                ];

                return (
                  <div
                    key={d.id}
                    className={'color-' + i}
                  >
                    <span>{d.name}</span>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 9,
                      }}
                    >
                      <div
                        style={{
                          width: 110,
                          height: 6,
                          borderRadius: 20,
                          overflow: 'hidden',
                          background: 'var(--track)',
                        }}
                      >
                        <div
                          style={{
                            width: `${clampPercentage(
                              utilization,
                            )}%`,
                            height: '100%',
                            borderRadius: 20,
                            background:
                              utilization > 100
                                ? 'var(--warning)'
                                : departmentColors[i],
                          }}
                        />
                      </div>

                      <span
                        style={{
                          minWidth: 38,
                          textAlign: 'right',
                          fontSize: 11,
                          color:
                            utilization > 100
                              ? 'var(--warning)'
                              : 'var(--muted)',
                        }}
                      >
                        {number(utilization)} %
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        </Panel>

        <Panel
          title="Actividad reciente"
          className="activity-panel"
          action={
            <Link
              className="text-button"
              to="/control"
            >
              Ver seguimiento
              <ChevronRight size={16} />
            </Link>
          }
        >
          <div className="activity-list">
            {w.audit.slice(0, 4).map((a) => (
              <div key={a.id}>
                <span className="list-icon color-1">
                  <Activity size={18} />
                </span>

                <div>
                  <b>
                    {a.action.replaceAll('_', ' ')}
                  </b>

                  <p>{a.detail}</p>

                  <small>
                    {new Date(
                      a.created_at,
                    ).toLocaleString('es-ES', {
                      timeZone: 'Europe/Madrid',
                      hour12: false,
                    })}
                  </small>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}
