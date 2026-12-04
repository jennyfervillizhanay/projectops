import { CalendarDays, Link2, Pencil } from 'lucide-react';
import { date } from '../lib/metrics';
import { taskStates } from '../lib/product';
import type { Task, Workspace } from '../lib/types';
import { Avatar, Badge, Modal, Progress } from './ui';
export function TaskDrawer({
  task,
  w,
  onClose,
  edit,
}: {
  task: Task;
  w: Workspace;
  onClose: () => void;
  edit: (t: Task) => void;
}) {
  const p = w.projects.find((p) => p.id === task.project_id)!;
  return (
    <Modal title={'T-' + task.id + ' · Detalle de tarea'} onClose={onClose} drawer>
      <div className="detail-content">
        <Badge value={task.status} />
        <h2 className="task-detail-heading">{task.name}</h2>
        <p className="subtle">{p.name}</p>
        <div className="detail-facts">
          <div>
            <small>Responsable</small>
            <span className="person">
              <Avatar name={task.owner} />
              {task.owner}
            </span>
          </div>
          <div>
            <small>Estado</small>
            <b>{taskStates.find((s) => s.id === task.status)?.label}</b>
          </div>
          <div>
            <small>Inicio previsto</small>
            <b>{date(task.start_date)}</b>
          </div>
          <div>
            <small>Fin previsto</small>
            <b>{date(task.end_date)}</b>
          </div>
          <div>
            <small>Inicio real</small>
            <b>{task.actual_start ? date(task.actual_start) : 'Sin registrar'}</b>
          </div>
          <div>
            <small>Fin real</small>
            <b>{task.actual_end ? date(task.actual_end) : 'Sin registrar'}</b>
          </div>
        </div>
        <Progress value={task.progress} />
        <h3>
          <Link2 size={16} />
          Dependencias
        </h3>
        {w.dependencies
          .filter((d) => d.successor_id === task.id)
          .map((d) => (
            <div className="detail-row" key={d.predecessor_id}>
              {w.tasks.find((t) => t.id === d.predecessor_id)?.name}
            </div>
          ))}
        <h3>
          <CalendarDays size={16} />
          Subtareas
        </h3>
        {w.tasks
          .filter((t) => t.parent_id === task.id)
          .map((t) => (
            <div className="detail-row" key={t.id}>
              {t.name}
              <span>{t.progress} %</span>
            </div>
          ))}
        {(w.me.role === 'ADMIN' || w.me.role === 'PMO' || w.me.id === p.owner_id) && (
          <button className="button primary" onClick={() => edit(task)}>
            <Pencil size={16} />
            Editar actividad
          </button>
        )}
      </div>
    </Modal>
  );
}
