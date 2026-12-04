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
  initialView = 'gantt',
}: {
  initialView?: string;
  w: Workspace;
  projects: Project[];
  edit: (t: Task) => void;
  create: () => void;
  depend: () => void;
  save: (path: string, method: string, body?: unknown) => Promise<void>;
  canWrite: boolean;
}) {
  const [view, setView] = useState(initialView),
    [zoom, setZoom] = useState(1),
    [scale, setScale] = useState('month');
  const scrollRef = useRef<HTMLDivElement>(null);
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
  const px = (scale === 'day' ? 28 : scale === 'week' ? 10 : 3.6) * zoom,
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
  if (scale !== 'month') {
    months.length = 0;
    const day = new Date(start + 'T12:00:00');
    while (day.toISOString().slice(0, 10) <= end) {
      const iso = day.toISOString().slice(0, 10);
      months.push({
        label: scale === 'day' ? iso.slice(8) : date(iso).slice(0, 5),
        x: offset(iso),
      });
      day.setDate(day.getDate() + (scale === 'week' ? 7 : 1));
    }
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
            <div className="actions">
              <select
                aria-label="Escala temporal"
                value={scale}
                onChange={(e) => setScale(e.target.value)}
              >
                <option value="day">Días</option>
                <option value="week">Semanas</option>
                <option value="month">Meses</option>
              </select>
              <button
                className="icon-button"
                aria-label="Retroceder cronograma"
                onClick={() => scrollRef.current?.scrollBy({ left: -400, behavior: 'smooth' })}
              >
                ‹
              </button>
              <button
                className="button secondary"
                onClick={() => {
                  if (scrollRef.current)
                    scrollRef.current.scrollLeft = Math.max(0, offset(w.today) - 180);
                }}
              >
                Hoy
              </button>
              <button
                className="icon-button"
                aria-label="Avanzar cronograma"
                onClick={() => scrollRef.current?.scrollBy({ left: 400, behavior: 'smooth' })}
              >
                ›
              </button>
            </div>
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
          <div className="gantt-scroll" ref={scrollRef}>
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
                      .sort((a, b) => a.phase_id - b.phase_id || a.id - b.id)
                      .map((t, index, list) => {
                        const base = w.baselines.find((b) => b.project_id === p.id),
                          bt = w.baselineTasks.find(
                            (b) => b.baseline_id === base?.id && b.task_id === t.id,
                          );
                        return (
                          <div key={t.id}>
                            {(index === 0 || list[index - 1].phase_id !== t.phase_id) && (
                              <div className="gantt-phase">
                                {w.phases.find((f) => f.id === t.phase_id)?.name}
                              </div>
                            )}
                            <div className="gantt-row">
                              <button className="gantt-label" onClick={() => edit(t)}>
                                <span>
                                  {t.parent_id ? '↳ ' : ''}
                                  {t.name}
                                </span>
                                <small>
                                  <Avatar name={t.owner} small />
                                  {t.owner} · {t.progress} % ·{' '}
                                  {w.phases.find((f) => f.id === t.phase_id)?.name}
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
                                  className={
                                    'gantt-bar color-' +
                                    ((p.id - 1) % 7) +
                                    (t.end_date < w.today && t.progress < 100 ? ' late' : '')
                                  }
                                  style={{
                                    left: offset(t.start_date),
                                    width: Math.max(22, duration(t.start_date, t.end_date) * px),
                                  }}
                                  aria-label={'Mover ' + t.name + ' · ' + t.progress + ' %'}
                                  title={`${t.name}: ${date(t.start_date)} — ${date(t.end_date)}${t.actual_start ? ' · Inicio real ' + date(t.actual_start) : ''}${t.actual_end ? ' · Fin real ' + date(t.actual_end) : ''}`}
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
                          </div>
                        );
                      })}
                    {w.milestones
                      .filter((m) => m.project_id === p.id)
                      .map((m) => (
                        <div className="gantt-row" key={'milestone' + m.id}>
                          <div className="gantt-label">
                            <span>{m.name}</span>
                            <small>
                              {m.completed ? 'Hito completado' : 'Hito previsto'} ·{' '}
                              {date(m.due_date)}
                            </small>
                          </div>
                          <div className="gantt-track" style={{ width }}>
                            <span
                              className={'milestone-diamond ' + (m.completed ? 'done' : '')}
                              style={{ left: offset(m.due_date) }}
                              title={m.name}
                            />
                          </div>
                        </div>
                      ))}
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
                <th className="numeric">Esfuerzo</th>
                <th className="numeric">Avance</th>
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
