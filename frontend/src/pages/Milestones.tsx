import { Check, Flag, Plus } from 'lucide-react';
import { Empty, Panel } from '../components/ui';
import { date } from '../lib/metrics';
import type { ModuleProps as Props } from '../lib/types';

export function Milestones({
  w,
  projects,
  save,
  create,
  canWrite,
  recordStatus,
  setRecordStatus,
}: Props) {
  const status = recordStatus || 'all',
    setStatus = (s: string) => setRecordStatus?.(s);
  const ids = new Set(projects.map((p) => p.id));
  const all = w.milestones.filter((m) => ids.has(m.project_id));
  const rows = all.filter(
    (m) =>
      status === 'all' ||
      (status === 'done'
        ? m.completed
        : status === 'late'
          ? !m.completed && m.due_date < w.today
          : !m.completed),
  );
  return (
    <Panel
      title="Hitos y entregables"
      action={
        <div className="actions">
          <select
            aria-label="Estado del hito"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">Todos los hitos</option>
            <option value="pending">Pendientes</option>
            <option value="late">Vencidos</option>
            <option value="done">Completados</option>
          </select>
          {canWrite && (
            <button className="button primary" onClick={() => create('milestone')}>
              <Plus size={16} />
              Nuevo hito
            </button>
          )}
        </div>
      }
    >
      <div className="milestones-grid">
        {rows.map((m) => (
          <div className="milestone-card" key={m.id}>
            <div className="milestone-card-top">
              <Flag size={19} />
              <span
                className={
                  'badge ' +
                  (m.completed ? 'finalizado' : m.due_date < w.today ? 'en_riesgo' : 'planificado')
                }
              >
                {m.completed ? 'Completado' : m.due_date < w.today ? 'Vencido' : 'Pendiente'}
              </span>
            </div>
            <small>{m.project}</small>
            <h3>{m.name}</h3>
            <p>Compromiso · {date(m.due_date)}</p>
            {canWrite && (
              <button
                className="button secondary"
                onClick={() =>
                  void save('/milestones/' + m.id, 'PUT', {
                    projectId: m.project_id,
                    name: m.name,
                    dueDate: m.due_date,
                    completed: !m.completed,
                  })
                }
              >
                <Check size={16} />
                {m.completed ? 'Reabrir hito' : 'Marcar completado'}
              </button>
            )}
          </div>
        ))}
      </div>
      {!rows.length && <Empty />}
    </Panel>
  );
}
