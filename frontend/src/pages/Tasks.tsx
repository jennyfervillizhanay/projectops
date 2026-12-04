import { CalendarDays, Link2, MoreHorizontal, Plus } from 'lucide-react';
import { useState } from 'react';
import { ActionMenu } from '../components/ActionMenu';
import { TaskDrawer } from '../components/TaskDrawer';
import { Avatar, Empty, Progress } from '../components/ui';
import { date, labels } from '../lib/metrics';
import { selectTasks } from '../lib/reportData';
import { projectTone, taskStates } from '../lib/product';
import type { ModuleProps, Task, TaskStatus } from '../lib/types';
export function Tasks({
  w,
  projects,
  save,
  create,
  canWrite,
  edit,
  filters,
  setFilters,
}: {
  edit: (t: Task) => void;
  filters: import('../lib/types').Filters;
  setFilters: (f: import('../lib/types').Filters) => void;
} & ModuleProps) {
  const [selected, setSelected] = useState<number>();
  const tasks = selectTasks(w, projects, filters);
  const task = w.tasks.find((t) => t.id === selected);
  const move = (t: Task, status: TaskStatus) =>
    save('/tasks/' + t.id + '/status', 'PUT', { status });
  return (
    <>
      <div className="view-toolbar">
        <div className="actions">
          <label className="checkbox">
            <input
              type="checkbox"
              checked={!!filters.mine}
              onChange={(e) => setFilters({ ...filters, mine: e.target.checked })}
            />
            Solo mis tareas
          </label>
          {canWrite && (
            <button className="button primary" onClick={() => create('task')}>
              <Plus size={16} />
              Nueva tarea
            </button>
          )}
        </div>
      </div>
      <div className="kanban">
        {taskStates.map((s) => (
          <section
            key={s.id}
            className="kanban-column"
            aria-label={s.label}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const t = tasks.find((t) => t.id === Number(e.dataTransfer.getData('task')));
              if (t && canWrite) void move(t, s.id);
            }}
          >
            <h2>
              <i className={'state-dot ' + s.id.toLowerCase()} />
              {s.label}
              <span>{tasks.filter((t) => t.status === s.id).length}</span>
            </h2>
            {tasks
              .filter((t) => t.status === s.id)
              .map((t) => (
                <article
                  key={t.id}
                  className={'task-card ' + projectTone(t.project_id)}
                  draggable={canWrite}
                  onDragStart={(e) => e.dataTransfer.setData('task', String(t.id))}
                >
                  <div className="task-card-meta">
                    <span>
                      T-{t.id} · {labels[t.priority]}
                    </span>
                    <Avatar name={t.owner} small />
                    <ActionMenu
                      label={'Acciones T-' + t.id}
                      trigger={<MoreHorizontal size={17} />}
                      className="icon-button"
                    >
                      <button onClick={() => setSelected(t.id)}>Ver detalle</button>
                      {canWrite && <button onClick={() => edit(t)}>Editar actividad</button>}
                    </ActionMenu>
                  </div>
                  <button className="card-title-button" onClick={() => setSelected(t.id)}>
                    <h3>{t.name}</h3>
                  </button>
                  <small>{projects.find((p) => p.id === t.project_id)?.name}</small>
                  <Progress value={t.progress} />
                  <div className="task-card-footer">
                    <span>
                      <CalendarDays size={13} />
                      {date(t.end_date)}
                    </span>
                    <span>
                      <Link2 size={13} />
                      {w.dependencies.filter((d) => d.successor_id === t.id).length}
                    </span>
                    <span>{w.tasks.filter((a) => a.parent_id === t.id).length} subt.</span>
                  </div>
                  {canWrite && (
                    <select
                      aria-label={'Cambiar estado T-' + t.id}
                      value={t.status}
                      onChange={(e) => void move(t, e.target.value as TaskStatus)}
                    >
                      {taskStates.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  )}
                </article>
              ))}
          </section>
        ))}
      </div>
      {!tasks.length && <Empty />}
      {task && (
        <TaskDrawer
          task={task}
          w={w}
          onClose={() => setSelected(undefined)}
          edit={(t) => {
            setSelected(undefined);
            edit(t);
          }}
        />
      )}
    </>
  );
}
