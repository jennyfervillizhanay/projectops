import { Download, Plus } from 'lucide-react';
import { Badge, Empty, Panel } from '../components/ui';
import { csv, date, labels, number, projectPlanned } from '../lib/metrics';
import type { ModuleProps as Props } from '../lib/types';

export function Reports({ w, projects, create, canWrite }: Props) {
  const ids = new Set(projects.map((p) => p.id));
  const rows = w.reports.filter((r) => ids.has(r.project_id));
  const due = w.milestones.filter((m) => ids.has(m.project_id) && m.due_date < w.today),
    onTime = due.filter((m) => m.completed).length;
  return (
    <>
      <div className="metric-strip">
        <div>
          <span>Proyectos finalizados</span>
          <strong>{projects.filter((p) => p.status === 'FINALIZADO').length}</strong>
        </div>
        <div>
          <span>Hitos vencidos sin completar</span>
          <strong>{due.length - onTime}</strong>
        </div>
        <div>
          <span>Cumplimiento de plazos</span>
          <strong>{number(due.length ? (onTime / due.length) * 100 : 0)} %</strong>
        </div>
        <div>
          <span>Informes publicados</span>
          <strong>{rows.length}</strong>
        </div>
      </div>
      <Panel
        title="Informe consolidado de estado"
        action={
          <div className="actions">
            <button
              className="button secondary"
              onClick={() =>
                csv('estado-portafolio', [
                  [
                    'Proyecto',
                    'Estado',
                    'Avance real %',
                    'Avance planificado %',
                    'Fin',
                    'Presupuesto EUR',
                    'Ejecutado EUR',
                  ],
                  ...projects.map((p) => [
                    p.name,
                    labels[p.status],
                    p.progress,
                    Math.round(projectPlanned(p, w)),
                    date(p.end_date),
                    p.budget,
                    p.spent,
                  ]),
                ])
              }
            >
              <Download size={16} />
              Exportar informe
            </button>
            {canWrite && (
              <button className="button primary" onClick={() => create('report')}>
                <Plus size={16} />
                Informe de estado
              </button>
            )}
          </div>
        }
      >
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Proyecto</th>
                <th>Real</th>
                <th>Planificado</th>
                <th>Desviación de avance</th>
                <th>Plazo</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{number(Number(p.progress))} %</td>
                  <td>{number(projectPlanned(p, w))} %</td>
                  <td>{number(Number(p.progress) - projectPlanned(p, w), 1)} pp</td>
                  <td>
                    {p.end_date < w.today && p.status !== 'FINALIZADO' ? (
                      <span className="danger-text">Vencido</span>
                    ) : (
                      'Dentro de plazo'
                    )}
                  </td>
                  <td>
                    <Badge value={p.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title="Informes publicados">
        <div className="report-list">
          {rows.map((r) => (
            <article key={r.id}>
              <div>
                <b>{projects.find((p) => p.id === r.project_id)?.name}</b>
                <small>{new Date(r.created_at).toLocaleString('es-ES')}</small>
              </div>
              <p>{r.summary}</p>
            </article>
          ))}
          {!rows.length && <Empty text="Aún no se han publicado informes de estado." />}
        </div>
      </Panel>
      <Panel title="Criterios de cálculo">
        <div className="formula-grid">
          <p>
            <b>Avance real</b>Σ(avance de tarea × esfuerzo) / Σ(esfuerzo). Portafolio: media de
            proyectos.
          </p>
          <p>
            <b>Avance planificado</b>Fracción de días transcurridos de cada tarea de la última línea
            base, ponderada por esfuerzo. Acotada entre 0 y 100 %.
          </p>
          <p>
            <b>Desviación presupuestaria</b>(Ejecutado − aprobado) / aprobado × 100. Con presupuesto
            cero se muestra 0 % y el importe ejecutado.
          </p>
          <p>
            <b>Utilización de recursos</b>Horas asignadas / capacidad semanal × 100. El mapa de
            carga usa el máximo simultáneo de cada semana.
          </p>
          <p>
            <b>Cumplimiento de plazos</b>Hitos completados / hitos con fecha vencida × 100, acotado
            al 100 %. Se consideran los hitos completados cuya fecha ya ha vencido.
          </p>
          <p>
            <b>Hitos vencidos</b>Fecha anterior a hoy, sin completar. Fechas calculadas en
            Europe/Madrid; días naturales.
          </p>
        </div>
      </Panel>
    </>
  );
}
