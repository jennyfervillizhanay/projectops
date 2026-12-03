import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Avatar, Panel } from '../components/ui';
import { date, load, number } from '../lib/metrics';
import type { ModuleProps as Props } from '../lib/types';

export function Resources({ w, projects, create, save, canWrite }: Props) {
  const [mode, setMode] = useState('capacity');
  const ids = new Set(projects.map((p) => p.id)),
    assignments = w.assignments.filter((a) => ids.has(a.project_id));
  const weeks = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(w.today + 'T12:00:00');
    d.setDate(d.getDate() + i * 7);
    return d.toISOString().slice(0, 10);
  });
  const total = w.resources.reduce((s, r) => s + Number(r.weekly_capacity), 0),
    used = w.resources.reduce((s, r) => s + load(assignments, r.id, w.today), 0);
  return (
    <>
      <div className="metric-strip">
        <div>
          <span>Capacidad semanal</span>
          <strong>{number(total)} h</strong>
        </div>
        <div>
          <span>Carga asignada hoy</span>
          <strong>{number(used)} h</strong>
        </div>
        <div>
          <span>Utilización</span>
          <strong>{number(total ? (used / total) * 100 : 0)} %</strong>
        </div>
        <div>
          <span>Sobreasignaciones</span>
          <strong>
            {
              w.resources.filter(
                (r) => load(assignments, r.id, w.today) > Number(r.weekly_capacity),
              ).length
            }
          </strong>
        </div>
      </div>
      <Panel
        title="Capacidad del equipo"
        action={
          <div className="actions">
            <div className="segmented">
              <button
                className={mode === 'capacity' ? 'selected' : ''}
                onClick={() => setMode('capacity')}
              >
                Mapa de carga
              </button>
              <button
                className={mode === 'assignments' ? 'selected' : ''}
                onClick={() => setMode('assignments')}
              >
                Asignaciones
              </button>
            </div>
            {canWrite && (
              <button className="button primary" onClick={() => create('assignment')}>
                <Plus size={16} />
                Asignar recurso
              </button>
            )}
          </div>
        }
      >
        <div className="table-scroll">
          {mode === 'capacity' ? (
            <table className="capacity-table">
              <thead>
                <tr>
                  <th>Persona / Especialidad</th>
                  <th>Capacidad</th>
                  {weeks.map((s) => (
                    <th key={s}>Semana {date(s).slice(0, 5)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {w.resources.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <span className="person">
                        <Avatar name={r.name} />
                        <span>
                          <b>{r.name}</b>
                          <small>{r.speciality}</small>
                        </span>
                      </span>
                    </td>
                    <td>{r.weekly_capacity} h/sem.</td>
                    {weeks.map((s) => {
                      const end = new Date(s + 'T12:00:00');
                      end.setDate(end.getDate() + 6);
                      const hours = load(assignments, r.id, s, end.toISOString().slice(0, 10)),
                        ratio = (hours / Number(r.weekly_capacity)) * 100;
                      return (
                        <td key={s}>
                          <div
                            className={
                              'heat-cell ' +
                              (ratio > 100
                                ? 'over'
                                : ratio >= 80
                                  ? 'high'
                                  : ratio > 0
                                    ? 'normal'
                                    : 'free')
                            }
                            title={`${hours} horas semanales en el pico del periodo`}
                          >
                            {number(ratio)} %<small>{hours} h</small>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Recurso</th>
                  <th>Proyecto</th>
                  <th>Horas/semana</th>
                  <th>Desde</th>
                  <th>Hasta</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {assignments.map((a) => (
                  <tr key={a.id}>
                    <td>{w.resources.find((r) => r.id === a.resource_id)?.name}</td>
                    <td>{projects.find((p) => p.id === a.project_id)?.name}</td>
                    <td>{a.hours} h</td>
                    <td>{date(a.start_date)}</td>
                    <td>{date(a.end_date)}</td>
                    <td>
                      {canWrite && (
                        <button
                          className="icon-button"
                          aria-label="Retirar asignación"
                          onClick={() => void save('/assignments/' + a.id, 'DELETE')}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="gantt-key">
          <span>
            <i className="free" />
            Sin asignación
          </span>
          <span>
            <i />
            Hasta el 79 %
          </span>
          <span>
            <i className="high" />
            80–100 %
          </span>
          <span>
            <i className="over" />
            Más del 100 %
          </span>
        </div>
      </Panel>
    </>
  );
}
