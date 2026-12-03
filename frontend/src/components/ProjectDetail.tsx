import { Bookmark, FilePenLine, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { date, labels, money, number, projectPlanned } from '../lib/metrics';
import type { Project, Task, Workspace } from '../lib/types';
import type { FormKind } from './Forms';
import { Avatar, Badge, Modal, Progress } from './ui';
export function ProjectDetail({
  p,
  w,
  onClose,
  create,
  editTask,
  save,
}: {
  p: Project;
  w: Workspace;
  onClose: () => void;
  create: (kind: FormKind, p?: Project) => void;
  editTask: (t: Task) => void;
  save: (path: string, method: string, body?: unknown) => Promise<void>;
}) {
  const [tab, setTab] = useState('resumen');
  const can =
    w.me.role === 'ADMIN' ||
    w.me.role === 'PMO' ||
    (w.me.role === 'MANAGER' && w.me.id === p.owner_id);
  const tasks = w.tasks.filter((t) => t.project_id === p.id);
  const milestones = w.milestones.filter((m) => m.project_id === p.id);
  const changes = w.changes.filter((c) => c.project_id === p.id);
  return (
    <Modal title={p.code + ' · Ficha de proyecto'} onClose={onClose} drawer>
      <div className="detail-title">
        <Badge value={p.status} />
        <h2>{p.name}</h2>
        <p>{p.description}</p>
        <div className="actions">
          {can && (
            <>
              <button className="button primary" onClick={() => create('project', p)}>
                <Pencil size={15} />
                Editar proyecto
              </button>
              <button className="button secondary" onClick={() => create('baseline', p)}>
                <Bookmark size={15} />
                Línea base
              </button>
            </>
          )}
        </div>
      </div>
      <div className="detail-tabs">
        {['resumen', 'actividades', 'raci', 'cambios', 'historial'].map((t) => (
          <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
            {t === 'raci' ? 'RACI' : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>
      <div className="detail-content">
        {tab === 'resumen' && (
          <>
            <div className="detail-facts">
              <div>
                <small>Responsable</small>
                <span className="person">
                  <Avatar name={p.owner} small />
                  {p.owner}
                </span>
              </div>
              <div>
                <small>Departamento</small>
                <b>{p.department}</b>
              </div>
              <div>
                <small>Inicio</small>
                <b>{date(p.start_date)}</b>
              </div>
              <div>
                <small>Fin comprometido</small>
                <b>{date(p.end_date)}</b>
              </div>
              <div>
                <small>Prioridad</small>
                <b>{labels[p.priority]}</b>
              </div>
              <div>
                <small>Presupuesto / Ejecución</small>
                <b>
                  {money(Number(p.budget))} / {money(Number(p.spent))}
                </b>
              </div>
            </div>
            <h3>Avance del proyecto</h3>
            <Progress value={Number(p.progress)} />
            <p className="subtle">
              {number(projectPlanned(p, w))} % planificado ·{' '}
              {number(Number(p.progress) - projectPlanned(p, w), 1)} pp de desviación
            </p>
            <h3>Ciclo de vida</h3>
            <div className="phase-list">
              {w.phases
                .filter((f) => f.project_id === p.id)
                .map((f) => (
                  <div key={f.id}>
                    <span>{f.position + 1}</span>
                    <b>{f.name}</b>
                    <small>
                      {tasks.filter((t) => t.phase_id === f.id && t.progress === 100).length}/
                      {tasks.filter((t) => t.phase_id === f.id).length} actividades
                    </small>
                  </div>
                ))}
            </div>
            <h3>Hitos y entregables</h3>
            {milestones.map((m) => (
              <div className="detail-row" key={m.id}>
                <span>{m.name}</span>
                <b>{m.completed ? 'Completado' : date(m.due_date)}</b>
              </div>
            ))}
            <h3>Líneas base</h3>
            {w.baselines
              .filter((b) => b.project_id === p.id)
              .map((b) => (
                <div className="detail-row" key={b.id}>
                  <span>
                    {b.name}
                    <small>{new Date(b.created_at).toLocaleDateString('es-ES')}</small>
                  </span>
                  <b>{money(Number(b.budget))}</b>
                </div>
              ))}
          </>
        )}
        {tab === 'actividades' && (
          <>
            {can && (
              <button className="button primary" onClick={() => create('task', p)}>
                <Plus size={16} />
                Nueva actividad
              </button>
            )}
            {tasks.map((t) => (
              <button className="task-row" onClick={() => editTask(t)} key={t.id}>
                <b>{t.name}</b>
                <small>
                  {date(t.start_date)} — {date(t.end_date)} · {t.owner}
                </small>
                <Progress value={t.progress} />
              </button>
            ))}
          </>
        )}
        {tab === 'raci' && (
          <>
            {can && (
              <button className="button primary" onClick={() => create('raci', p)}>
                <Plus size={16} />
                Asignar responsabilidad
              </button>
            )}
            <p className="form-hint">
              R: ejecución · A: responsable final · C: consultado · I: informado. Solo puede existir
              una A por proyecto.
            </p>
            {w.raci
              .filter((r) => r.project_id === p.id)
              .map((r) => (
                <div className="detail-row" key={r.user_id}>
                  <span>{w.users.find((u) => u.id === r.user_id)?.name}</span>
                  <b className="raci-letter">{r.responsibility}</b>
                </div>
              ))}
          </>
        )}
        {tab === 'cambios' && (
          <>
            {can && (
              <button className="button primary" onClick={() => create('change', p)}>
                <FilePenLine size={16} />
                Solicitar cambio
              </button>
            )}
            {changes.map((c) => (
              <article className="change-card" key={c.id}>
                <Badge value={c.status} />
                <h3>{c.title}</h3>
                <p>{c.reason}</p>
                <small>
                  {c.author} · {new Date(c.created_at).toLocaleDateString('es-ES')}
                </small>
                {c.status === 'PENDIENTE' && ['ADMIN', 'PMO'].includes(w.me.role) && (
                  <div className="actions">
                    <button
                      className="button primary"
                      onClick={() => void save('/changes/' + c.id, 'PUT', { status: 'APROBADO' })}
                    >
                      Aprobar
                    </button>
                    <button
                      className="button secondary"
                      onClick={() => void save('/changes/' + c.id, 'PUT', { status: 'RECHAZADO' })}
                    >
                      Rechazar
                    </button>
                  </div>
                )}
              </article>
            ))}
            {!changes.length && <p className="subtle">Sin solicitudes de cambio.</p>}
            <p className="form-hint">
              La aprobación registra la decisión. Las fechas y el presupuesto se modifican desde la
              ficha para aplicar las validaciones de planificación.
            </p>
          </>
        )}
        {tab === 'historial' &&
          w.audit
            .filter(
              (a) =>
                (a.entity === 'PROYECTO' && a.entity_id === p.id) ||
                (a.entity === 'TAREA' && tasks.some((t) => t.id === a.entity_id)) ||
                (a.entity === 'CAMBIO' && changes.some((c) => c.id === a.entity_id)),
            )
            .map((a) => (
              <div className="audit-item" key={a.id}>
                <span className="live-dot" />
                <div>
                  <b>{a.action.replaceAll('_', ' ')}</b>
                  <p>{a.detail}</p>
                  <small>
                    {a.actor} ·{' '}
                    {new Date(a.created_at).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })}
                  </small>
                </div>
              </div>
            ))}
      </div>
    </Modal>
  );
}
