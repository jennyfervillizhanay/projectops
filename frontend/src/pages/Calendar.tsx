import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DateField } from '../components/DateField';
import { Avatar, Badge, Empty, Modal, Panel } from '../components/ui';
import { date } from '../lib/metrics';
import { kindLabels, projectTone } from '../lib/product';
import type { ModuleProps } from '../lib/types';
export function Calendar({
  w,
  projects,
  create,
  open,
  canWrite,
  onRangeChange,
}: ModuleProps & { onRangeChange?: (range: { from: string; to: string }) => void }) {
  const [view, setView] = useState('month'),
    [cursor, setCursor] = useState(w.today),
    [selected, setSelected] = useState<string>();
  const ids = new Set(projects.map((p) => p.id));
  const events = [
    ...w.milestones
      .filter((m) => ids.has(m.project_id))
      .map((m) => ({
        id: 'm' + m.id,
        project: m.project_id,
        title: m.name,
        start: m.due_date,
        end: m.due_date,
        kind: 'Hito',
        owner: projects.find((p) => p.id === m.project_id)!.owner,
        status: m.completed ? 'Completado' : 'Pendiente',
      })),
    ...w.tasks
      .filter((t) => ids.has(t.project_id))
      .map((t) => ({
        id: 't' + t.id,
        project: t.project_id,
        title: t.name,
        start: t.start_date,
        end: t.end_date,
        kind: 'Actividad',
        owner: t.owner,
        status: t.progress + ' %',
      })),
    ...w.governance
      .filter((g) => ids.has(g.project_id) && ['COMITE', 'REVISION'].includes(g.kind))
      .map((g) => ({
        id: 'g' + g.id,
        project: g.project_id,
        title: g.title,
        start: g.due_date,
        end: g.due_date,
        kind: kindLabels[g.kind],
        owner: g.owner,
        status: g.status,
      })),
  ];
  const current = new Date(cursor + 'T12:00:00');
  const add = (date: string, n: number) => {
    const d = new Date(date + 'T12:00:00');
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const monthStart = new Date(current.getFullYear(), current.getMonth(), 1, 12),
    monthEnd = new Date(current.getFullYear(), current.getMonth() + 1, 0, 12);
  const first =
    view === 'month'
      ? add(monthStart.toISOString().slice(0, 10), -(monthStart.getDay() + 6) % 7)
      : view === 'week'
        ? add(cursor, -(current.getDay() + 6) % 7)
        : cursor;
  const cells = Array.from(
    {
      length:
        view === 'month'
          ? Math.ceil((((monthStart.getDay() + 6) % 7) + monthEnd.getDate()) / 7) * 7
          : view === 'week'
            ? 7
            : 1,
    },
    (_, i) => add(first, i),
  );
  const rangeFrom = view === 'agenda' ? monthStart.toISOString().slice(0, 10) : first;
  const rangeTo = view === 'agenda' ? monthEnd.toISOString().slice(0, 10) : cells[cells.length - 1];
  useEffect(() => {
    onRangeChange?.({ from: rangeFrom, to: rangeTo });
  }, [rangeFrom, rangeTo, onRangeChange]);
  const active = events.find((e) => e.id === selected);
  const shift = (dir: number) => {
    if (view === 'month') {
      const d = new Date(current);
      d.setDate(1);
      d.setMonth(d.getMonth() + dir);
      setCursor(d.toISOString().slice(0, 10));
    } else setCursor(add(cursor, dir * (view === 'week' ? 7 : 1)));
  };
  return (
    <Panel
      title="Calendario de planificación"
      action={
        <div className="actions">
          <div className="segmented">
            {[
              ['day', 'Día'],
              ['week', 'Semana'],
              ['month', 'Mes'],
              ['agenda', 'Agenda'],
            ].map(([id, label]) => (
              <button
                key={id}
                onClick={() => setView(id)}
                className={view === id ? 'selected' : ''}
              >
                {label}
              </button>
            ))}
          </div>
          {canWrite && (
            <button className="button primary" onClick={() => create('milestone')}>
              <Plus size={16} />
              Hito
            </button>
          )}
        </div>
      }
    >
      <div className="calendar-toolbar">
        <DateField
          label="Fecha del calendario"
          value={cursor}
          onValueChange={(value) => {
            if (value) setCursor(value);
          }}
        />
        <div className="actions">
          <button className="icon-button" aria-label="Periodo anterior" onClick={() => shift(-1)}>
            <ChevronLeft size={18} />
          </button>
          <h3>{current.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}</h3>
          <button className="icon-button" aria-label="Periodo siguiente" onClick={() => shift(1)}>
            <ChevronRight size={18} />
          </button>
        </div>
        <button className="button secondary" onClick={() => setCursor(w.today)}>
          Hoy
        </button>
      </div>
      {view === 'agenda' ? (
        <div className="agenda-list">
          {events
            .filter(
              (e) =>
                e.start <= monthEnd.toISOString().slice(0, 10) &&
                e.end >= monthStart.toISOString().slice(0, 10),
            )
            .sort((a, b) => a.start.localeCompare(b.start))
            .map((e) => (
              <button
                className={projectTone(e.project)}
                key={e.id}
                onClick={() => setSelected(e.id)}
              >
                <CalendarDays size={18} />
                <span>
                  <b>{e.title}</b>
                  <small>
                    {e.kind} · {date(e.start)} — {date(e.end)}
                  </small>
                </span>
                <Badge value={e.status} />
              </button>
            ))}
        </div>
      ) : (
        <div className={'calendar-scroll ' + (view === 'day' ? 'daily' : '')}>
          <div className={'calendar-grid ' + (view === 'day' ? 'day-view' : '')}>
            {view !== 'day' &&
              ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => (
                <div key={d} className="weekday">
                  {d}
                </div>
              ))}
            {cells.map((day) => {
              const dayEvents = events.filter((e) => e.start <= day && e.end >= day);
              return (
                <div
                  className={
                    'calendar-cell ' +
                    (day === w.today ? 'is-today' : '') +
                    (day.slice(0, 7) !== cursor.slice(0, 7) ? ' outside' : '')
                  }
                  key={day}
                >
                  <span className="calendar-day">
                    {view === 'month' ? Number(day.slice(8)) : date(day)}
                  </span>
                  {dayEvents.slice(0, view === 'month' ? 2 : dayEvents.length).map((e) => (
                    <button
                      key={e.id}
                      className={'calendar-event ' + projectTone(e.project)}
                      title={e.title + ' · ' + projects.find((p) => p.id === e.project)?.name}
                      onClick={() => setSelected(e.id)}
                    >
                      <small>{e.kind}</small>
                      <b>{e.title}</b>
                    </button>
                  ))}
                  {view === 'month' && dayEvents.length > 2 && (
                    <button
                      className="calendar-more"
                      onClick={() => {
                        setCursor(day);
                        setView('day');
                      }}
                    >
                      +{dayEvents.length - 2} eventos
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {!events.length && <Empty />}
      {active && (
        <Modal title={active.kind + ' · Detalle'} onClose={() => setSelected(undefined)} drawer>
          <div className="detail-content">
            <span className={'project-icon ' + projectTone(active.project)}>
              <CalendarDays size={24} />
            </span>
            <h2 className="task-detail-heading">{active.title}</h2>
            <p>{projects.find((p) => p.id === active.project)?.name}</p>
            <div className="detail-facts">
              <div>
                <small>Responsable</small>
                <span className="person">
                  <Avatar name={active.owner} />
                  {active.owner}
                </span>
              </div>
              <div>
                <small>Estado</small>
                <b>{active.status}</b>
              </div>
              <div>
                <small>Desde</small>
                <b>{date(active.start)}</b>
              </div>
              <div>
                <small>Hasta</small>
                <b>{date(active.end)}</b>
              </div>
            </div>
            <button
              className="button primary"
              onClick={() => {
                setSelected(undefined);
                open(projects.find((p) => p.id === active.project)!);
              }}
            >
              Consultar proyecto
            </button>
          </div>
        </Modal>
      )}
    </Panel>
  );
}
