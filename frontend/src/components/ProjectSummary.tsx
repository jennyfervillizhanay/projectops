import { CalendarDays, Flag, Info, ListTodo, Scale, TriangleAlert } from 'lucide-react';
import { date, duration, money, number, projectPlanned } from '../lib/metrics';
import type { Project, Task, Workspace } from '../lib/types';
import { Avatar, Badge, Empty, Panel, Progress } from './ui';
export function ProjectSummary({
  p,
  w,
  tab,
  editTask,
}: {
  p: Project;
  w: Workspace;
  tab: (t: string) => void;
  editTask: (t: Task) => void;
}) {
  const tasks = w.tasks.filter((t) => t.project_id === p.id),
    milestones = w.milestones.filter((m) => m.project_id === p.id),
    decisions = w.governance.filter((g) => g.project_id === p.id && g.kind === 'DECISION'),
    risks = w.governance.filter(
      (g) =>
        g.project_id === p.id && ['RIESGO', 'BLOQUEO'].includes(g.kind) && g.status === 'ABIERTO',
    );
  return (
    <div className="project-summary-grid">
      <Panel
        title="Plan del proyecto"
        className="summary-plan"
        action={
          <button className="text-button" onClick={() => tab('planificacion')}>
            <CalendarDays size={15} />
            Abrir Gantt
          </button>
        }
      >
        <div className="phase-schedule">
          {w.phases
            .filter((f) => f.project_id === p.id)
            .map((f, i) => {
              const items = tasks.filter((t) => t.phase_id === f.id),
                start = items.map((t) => t.start_date).sort()[0],
                end = items
                  .map((t) => t.end_date)
                  .sort()
                  .at(-1);
              return (
                <div key={f.id}>
                  <span className={'list-icon color-' + i}>{i + 1}</span>
                  <b>{f.name}</b>
                  <div>
                    {start && end ? (
                      <span
                        className={'phase-schedule-bar color-' + i}
                        style={{
                          marginLeft:
                            Math.max(
                              0,
                              ((duration(p.start_date, start) - 1) /
                                duration(p.start_date, p.end_date)) *
                                100,
                            ) + '%',
                          width:
                            Math.max(
                              2,
                              (duration(start, end) / duration(p.start_date, p.end_date)) * 100,
                            ) + '%',
                        }}
                        title={date(start) + ' — ' + date(end)}
                      />
                    ) : (
                      <small>Sin actividades</small>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
        <div className="summary-plan-footer">
          <span>{date(p.start_date)}</span>
          <span>{date(p.end_date)}</span>
        </div>
        <div className="summary-progress">
          <span>Avance real frente a línea base</span>
          <Progress value={Number(p.progress)} />
          <small>{number(projectPlanned(p, w))} % planificado</small>
        </div>
      </Panel>
      <Panel
        title="Decisiones"
        className="summary-decisions"
        action={
          <button className="text-button" onClick={() => tab('decisiones')}>
            Consultar registro
          </button>
        }
      >
        {decisions.length ? (
          <div className="summary-records">
            {decisions.slice(0, 3).map((g) => (
              <button key={g.id} onClick={() => tab('decisiones')}>
                <span className="list-icon color-1">
                  <Scale size={18} />
                </span>
                <span>
                  <b>{g.title}</b>
                  <small>
                    {date(g.due_date)} · {g.status === 'ABIERTO' ? 'Pendiente' : 'Resuelto'}
                  </small>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <Empty text="Sin decisiones registradas. El registro está disponible en su pestaña." />
        )}
      </Panel>
      <Panel
        title="Hitos y entregables"
        className="summary-milestones"
        action={
          <button className="text-button" onClick={() => tab('hitos')}>
            {milestones.filter((m) => m.completed).length}/{milestones.length}
          </button>
        }
      >
        <div className="summary-records">
          {milestones.map((m) => (
            <button key={m.id} onClick={() => tab('hitos')}>
              <span className={'list-icon ' + (m.completed ? 'color-4' : 'color-1')}>
                <Flag size={17} />
              </span>
              <span>
                <b>{m.name}</b>
                <small>{date(m.due_date)}</small>
              </span>
              <Badge value={m.completed ? 'COMPLETADO' : 'PENDIENTE'} />
            </button>
          ))}
          {!milestones.length && <Empty text="Sin hitos definidos." />}
        </div>
      </Panel>
      <Panel
        title="Actividades pendientes"
        className="summary-tasks"
        action={
          <button className="text-button" onClick={() => tab('actividades')}>
            <ListTodo size={15} />
            Ver todas
          </button>
        }
      >
        <div className="summary-records">
          {tasks
            .filter((t) => t.progress < 100)
            .slice(0, 4)
            .map((t) => (
              <button key={t.id} onClick={() => editTask(t)}>
                <span>
                  <b>{t.name}</b>
                  <small>{date(t.end_date)}</small>
                </span>
                <Avatar name={t.owner} small />
              </button>
            ))}
          {!tasks.some((t) => t.progress < 100) && <Empty text="No hay actividades pendientes." />}
        </div>
      </Panel>
      <Panel title="Información del proyecto" className="summary-info" action={<Info size={17} />}>
        <dl>
          <div>
            <dt>Presupuesto</dt>
            <dd>{money(Number(p.budget))}</dd>
          </div>
          <div>
            <dt>Ejecutado</dt>
            <dd>{money(Number(p.spent))}</dd>
          </div>
          <div>
            <dt>Departamento</dt>
            <dd>{p.department}</dd>
          </div>
          <div>
            <dt>Programa</dt>
            <dd>{p.program}</dd>
          </div>
          <div>
            <dt>Objetivo estratégico</dt>
            <dd>{p.strategic_goal}</dd>
          </div>
        </dl>
      </Panel>
      {risks.length > 0 && (
        <Panel
          title="Riesgos y bloqueos"
          className="summary-risks"
          action={
            <button className="text-button" onClick={() => tab('dependencias')}>
              Consultar seguimiento
            </button>
          }
        >
          <div className="summary-records">
            {risks.map((g) => (
              <button key={g.id} onClick={() => tab('dependencias')}>
                <span className="list-icon color-6">
                  <TriangleAlert size={18} />
                </span>
                <span>
                  <b>{g.title}</b>
                  <small>{g.context}</small>
                </span>
                <Badge value={g.severity} />
              </button>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}
