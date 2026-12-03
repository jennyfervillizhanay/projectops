import { CalendarDays, Layers3, Link2, Plus, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { Avatar, Empty, Panel, Progress } from '../components/ui';
import { date, duration } from '../lib/metrics';
import type { Project, Task, Workspace } from '../lib/types';
export function Planning({
  w,
  projects,
  edit,
  create,
  depend,
  save,
  canWrite,
}: {
  w: Workspace;
  projects: Project[];
  edit: (t: Task) => void;
  create: () => void;
  depend: () => void;
  save: (path: string, method: string, body?: unknown) => Promise<void>;
  canWrite: boolean;
}) {
  const [view, setView] = useState('gantt'),
    [zoom, setZoom] = useState(1);
  const drag = useRef<{ id: number; x: number } | null>(null);
  const ids = new Set(projects.map((p) => p.id)),
    tasks = w.tasks.filter((t) => ids.has(t.project_id));
  const baselineIds = new Set(
    projects.map((p) => w.baselines.find((b) => b.project_id === p.id)?.id),
  );
  const referenceTasks = w.baselineTasks.filter((t) => baselineIds.has(t.baseline_id));
  const timeline = [...tasks, ...referenceTasks];
  const start = timeline.length ? timeline.map((t) => t.start_date).sort()[0] : w.today;
  const end = timeline.length
    ? timeline
        .map((t) => t.end_date)
        .sort()
        .at(-1)!
    : w.today;
  const days = duration(start, end);
  const px = 3.6 * zoom,
    width = Math.max(700, days * px);
  const offset = (d: string) => (duration(start, d) - 1) * px;
  const months: { label: string; x: number }[] = [];
  const iter = new Date(start + 'T12:00:00');
  iter.setDate(1);
  while (iter.toISOString().slice(0, 10) <= end) {
    months.push({
      label: iter.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' }),
      x: Math.max(0, offset(iter.toISOString().slice(0, 10))),
    });
    iter.setMonth(iter.getMonth() + 1);
  }
  async function drop(t: Task, x: number) {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== t.id) return;
    const shift = Math.round((x - d.x) / px);
    if (!shift) return;
    const add = (s: string) => {
      const a = new Date(s + 'T12:00:00');
      a.setDate(a.getDate() + shift);
      return a.toISOString().slice(0, 10);
    };
    await save('/tasks/' + t.id, 'PUT', {
      projectId: t.project_id,
      phaseId: t.phase_id,
      parentId: t.parent_id,
      name: t.name,
      ownerId: t.owner_id,
      startDate: add(t.start_date),
      endDate: add(t.end_date),
      progress: t.progress,
      effort: Number(t.effort),
    });
  }
  return (
    <Panel
      title="Cronograma de actividades"
      action={
        <div className="actions">
          <div className="segmented">
            <button className={view === 'gantt' ? 'selected' : ''} onClick={() => setView('gantt')}>
              <CalendarDays size={15} />
              Gantt
            </button>
            <button className={view === 'edt' ? 'selected' : ''} onClick={() => setView('edt')}>
              <Layers3 size={15} />
              EDT
            </button>
          </div>
          {canWrite && (
            <>
              <button className="button secondary" onClick={depend}>
                <Link2 size={15} />
                Dependencia
              </button>
              <button className="button primary" onClick={create}>
                <Plus size={16} />
                Actividad
              </button>
            </>
          )}
        </div>
      }
    >
      {view === 'gantt' ? (
        <>
          <div className="gantt-toolbar">
            <p>Arrastra una barra para desplazar sus fechas. Pulsa su nombre para editar.</p>
            <label>
              Escala{' '}
              <input
                aria-label="Escala de Gantt"
                type="range"
                min="1"
                max="3"
                step="0.5"
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
              />
            </label>
          </div>
          <div className="gantt-scroll">
            <div className="gantt" style={{ width: width + 290 }}>
              <div className="gantt-head">
                <div>ACTIVIDAD / RESPONSABLE</div>
                <div className="gantt-months" style={{ width }}>
                  {months.map((m) => (
                    <span key={m.label} style={{ left: m.x }}>
                      {m.label}
                    </span>
                  ))}
                </div>
              </div>
              <div className="gantt-body">
                {projects.map((p) => (
                  <div key={p.id}>
                    <div className="gantt-project">
                      <strong>
                        {p.code} · {p.name}
                      </strong>
                      <span>
                        {date(p.start_date)} — {date(p.end_date)}
                      </span>
                    </div>
                    {tasks
                      .filter((t) => t.project_id === p.id)
                      .map((t) => {
                        const base = w.baselines.find((b) => b.project_id === p.id),
                          bt = w.baselineTasks.find(
                            (b) => b.baseline_id === base?.id && b.task_id === t.id,
                          );
                        return (
                          <div className="gantt-row" key={t.id}>
                            <button className="gantt-label" onClick={() => edit(t)}>
                              <span>
                                {t.parent_id ? '↳ ' : ''}
                                {t.name}
                              </span>
                              <small>
                                <Avatar name={t.owner} small />
                                {t.owner} · {t.progress} %
                              </small>
                            </button>
                            <div
                              className="gantt-track"
                              style={{ width, backgroundSize: `${30 * px}px 100%` }}
                            >
                              {bt && (
                                <div
                                  className="baseline-bar"
                                  title="Línea base"
                                  style={{
                                    left: offset(bt.start_date),
                                    width: duration(bt.start_date, bt.end_date) * px,
                                  }}
                                />
                              )}
                              <button
                                disabled={!canWrite}
                                className={'gantt-bar tone-' + (p.id % 4)}
                                style={{
                                  left: offset(t.start_date),
                                  width: Math.max(22, duration(t.start_date, t.end_date) * px),
                                }}
                                aria-label={'Mover ' + t.name}
                                title={`${t.name}: ${date(t.start_date)} — ${date(t.end_date)}`}
                                onPointerDown={(e) => {
                                  drag.current = { id: t.id, x: e.clientX };
                                  e.currentTarget.setPointerCapture(e.pointerId);
                                }}
                                onPointerUp={(e) => void drop(t, e.clientX)}
                                onDoubleClick={() => edit(t)}
                              >
                                <i style={{ width: t.progress + '%' }} />
                                <span>{t.progress} %</span>
                              </button>
                              {w.today >= start && w.today <= end && (
                                <div className="today-line" style={{ left: offset(w.today) }} />
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="gantt-key">
            <span>
              <i />
              Ejecución
            </span>
            <span>
              <i className="base" />
              Línea base
            </span>
            <span>
              <i className="today" />
              Hoy · {date(w.today)}
            </span>
          </div>
        </>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>EDT / Actividad</th>
                <th>Fase</th>
                <th>Responsable</th>
                <th>Periodo</th>
                <th>Esfuerzo</th>
                <th>Avance</th>
              </tr>
            </thead>
            <tbody>
              {projects.flatMap((p) =>
                w.phases
                  .filter((f) => f.project_id === p.id)
                  .flatMap((f) =>
                    tasks
                      .filter((t) => t.phase_id === f.id)
                      .map((t, i) => (
                        <tr key={t.id}>
                          <td>
                            <button className="text-button" onClick={() => edit(t)}>
                              {p.id}.{f.position + 1}.{i + 1} {t.parent_id ? '↳ ' : ''}
                              {t.name}
                            </button>
                          </td>
                          <td>{f.name}</td>
                          <td>{t.owner}</td>
                          <td>
                            {date(t.start_date)} — {date(t.end_date)}
                          </td>
                          <td>{t.effort} h</td>
                          <td>
                            <Progress value={t.progress} />
                          </td>
                        </tr>
                      )),
                  ),
              )}
            </tbody>
          </table>
        </div>
      )}
      {!tasks.length && <Empty />}
      <details className="dependencies">
        <summary>
          Dependencias fin a inicio <span className="subtle">Consultar relaciones</span>
        </summary>
        {w.dependencies
          .filter((d) => tasks.some((t) => t.id === d.predecessor_id))
          .map((d) => (
            <div key={d.predecessor_id + '-' + d.successor_id}>
              <Link2 size={15} />
              <span>
                {tasks.find((t) => t.id === d.predecessor_id)?.name}{' '}
                <span className="subtle">→</span> {tasks.find((t) => t.id === d.successor_id)?.name}
              </span>
              {canWrite && (
                <button
                  className="icon-button"
                  aria-label="Retirar dependencia"
                  onClick={() =>
                    void save(
                      `/dependencies?predecessorId=${d.predecessor_id}&successorId=${d.successor_id}`,
                      'DELETE',
                    )
                  }
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
      </details>
    </Panel>
  );
}
