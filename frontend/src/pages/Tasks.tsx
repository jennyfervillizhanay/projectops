import { CalendarDays, Link2, MoreHorizontal, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { TaskDrawer } from '../components/TaskDrawer';
import { Avatar, Empty, Progress } from '../components/ui';
import { date, labels } from '../lib/metrics';
import { projectTone, taskStates } from '../lib/product';
import type { ModuleProps, Task, TaskStatus } from '../lib/types';
export function Tasks({
  w,
  projects,
  save,
  create,
  canWrite,
  edit,
}: { edit: (t: Task) => void } & ModuleProps) {
  const [search, setSearch] = useState(''),
    [mine, setMine] = useState(false),
    [selected, setSelected] = useState<number>();
  const ids = new Set(projects.map((p) => p.id));
  const tasks = w.tasks.filter(
    (t) =>
      ids.has(t.project_id) &&
      (!mine || t.owner_id === w.me.id) &&
      (t.name + ' ' + t.owner).toLowerCase().includes(search.toLowerCase()),
  );
  const task = w.tasks.find((t) => t.id === selected);
  const move = (t: Task, status: TaskStatus) =>
    save('/tasks/' + t.id + '/status', 'PUT', { status });
  return (
    <>
      <div className="view-toolbar">
        <div className="search-field">
          <Search size={16} />
          <input
            aria-label="Buscar tareas"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar tareas o responsables…"
          />
        </div>
        <div className="actions">
          <label className="checkbox">
            <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} />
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
                    <details className="context-menu">
                      <summary aria-label={'Acciones T-' + t.id}>
                        <MoreHorizontal size={17} />
                      </summary>
                      <div>
                        <button onClick={() => setSelected(t.id)}>Ver detalle</button>
                        {canWrite && <button onClick={() => edit(t)}>Editar actividad</button>}
                      </div>
                    </details>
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
