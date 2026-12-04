import { CalendarDays, Check, Plus, Scale, TriangleAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { DateField } from '../components/DateField';
import { Avatar, Badge, Empty, Modal, Panel } from '../components/ui';
import { date, money } from '../lib/metrics';
import { kindLabels, projectTone } from '../lib/product';
import type { ModuleProps } from '../lib/types';
export function Governance({
  w,
  projects,
  save,
  persist,
  create,
  canWrite,
  kind,
  recordStatus,
  setRecordStatus,
}: { kind: 'changes' | 'decisions' | 'risks' | 'committees' | 'control' } & ModuleProps) {
  const [form, setForm] = useState(false),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const status = recordStatus ?? 'ABIERTO',
    setStatus = (s: string) => setRecordStatus?.(s);
  const kinds: Record<string, string[]> = {
    decisions: ['DECISION'],
    risks: ['RIESGO', 'BLOQUEO'],
    committees: ['COMITE', 'REVISION'],
    control: ['RIESGO', 'BLOQUEO', 'DECISION', 'COMITE', 'REVISION'],
  };
  const ids = new Set(projects.map((p) => p.id));
  const entries = w.governance.filter(
    (g) =>
      ids.has(g.project_id) &&
      (kinds[kind] || []).includes(g.kind) &&
      (!status || g.status === status),
  );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const raw = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    try {
      await (persist || save)('/governance', 'POST', {
        ...raw,
        projectId: Number(raw.projectId),
        ownerId: Number(raw.ownerId),
      });
      setForm(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Panel
        title={kind === 'changes' ? 'Control de cambios' : 'Registro de seguimiento'}
        action={
          <div className="actions">
            {kind !== 'changes' && (
              <select
                aria-label="Estado de seguimiento"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="ABIERTO">Abiertos</option>
                <option value="RESUELTO">Resueltos</option>
                <option value="CANCELADO">Cancelados</option>
                <option value="">Todos</option>
              </select>
            )}
            {canWrite && (
              <button
                className="button primary"
                onClick={() => (kind === 'changes' ? create('change') : setForm(true))}
              >
                <Plus size={16} />
                {kind === 'changes' ? 'Solicitar cambio' : 'Nuevo registro'}
              </button>
            )}
          </div>
        }
      >
        {kind === 'changes' ? (
          <div className="governance-grid">
            {w.changes
              .filter((c) => ids.has(c.project_id))
              .map((c) => (
                <article key={c.id} className={'governance-card ' + projectTone(c.project_id)}>
                  <div className="actions">
                    <Scale size={20} />
                    <Badge value={c.status} />
                  </div>
                  <small>
                    CR-{c.id} · {projects.find((p) => p.id === c.project_id)?.name}
                  </small>
                  <h3>{c.title}</h3>
                  <p>{c.reason}</p>
                  <dl>
                    <div>
                      <dt>Alcance</dt>
                      <dd>{c.scope_impact || 'Sin impacto declarado'}</dd>
                    </div>
                    <div>
                      <dt>Impacto temporal</dt>
                      <dd>{c.time_impact || 0} días</dd>
                    </div>
                    <div>
                      <dt>Impacto presupuestario</dt>
                      <dd>{money(Number(c.budget_impact || 0))}</dd>
                    </div>
                    <div>
                      <dt>Solicitante</dt>
                      <dd>{c.author}</dd>
                    </div>
                    <div>
                      <dt>Responsable</dt>
                      <dd>{w.users.find((u) => u.id === c.owner_id)?.name || c.author}</dd>
                    </div>
                    <div>
                      <dt>Resolución</dt>
                      <dd>{c.resolution || 'Pendiente de resolución'}</dd>
                    </div>
                  </dl>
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
                        onClick={() =>
                          void save('/changes/' + c.id, 'PUT', { status: 'RECHAZADO' })
                        }
                      >
                        Rechazar
                      </button>
                    </div>
                  )}
                </article>
              ))}
          </div>
        ) : (
          <div className="governance-grid">
            {entries.map((g) => (
              <article className={'governance-card ' + projectTone(g.project_id)} key={g.id}>
                <div className="actions">
                  {g.kind === 'DECISION' ? (
                    <Scale size={20} />
                  ) : ['COMITE', 'REVISION'].includes(g.kind) ? (
                    <CalendarDays size={20} />
                  ) : (
                    <TriangleAlert size={20} />
                  )}
                  <span className="badge">{kindLabels[g.kind]}</span>
                  <Badge value={g.severity} />
                </div>
                <small>
                  REG-{g.id} · {projects.find((p) => p.id === g.project_id)?.name}
                </small>
                <h3>{g.title}</h3>
                <p>{g.context}</p>
                {g.alternatives && (
                  <p>
                    <b>Alternativas: </b>
                    {g.alternatives}
                  </p>
                )}
                {g.impact && (
                  <p>
                    <b>Impacto: </b>
                    {g.impact}
                  </p>
                )}
                <div className="card-footer">
                  <span className="person">
                    <Avatar name={g.owner} small />
                    {g.owner}
                  </span>
                  <span>{date(g.due_date)}</span>
                </div>
                {canWrite && (
                  <button
                    className="button secondary"
                    onClick={() =>
                      void save('/governance/' + g.id, 'PUT', {
                        status: g.status === 'ABIERTO' ? 'RESUELTO' : 'ABIERTO',
                      })
                    }
                  >
                    <Check size={16} />
                    {g.status === 'ABIERTO' ? 'Marcar resuelto' : 'Reabrir'}
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
        {kind !== 'changes' && !entries.length && (
          <Empty text="No hay registros con estos filtros." />
        )}
      </Panel>
      {form && (
        <Modal title="Nuevo registro de gobernanza" onClose={() => setForm(false)}>
          <form onSubmit={submit}>
            <div className="form-grid">
              <label>
                Proyecto
                <select name="projectId" required>
                  {projects
                    .filter((p) => w.me.role !== 'MANAGER' || p.owner_id === w.me.id)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Tipo
                <select name="kind">
                  {(kinds[kind] || kinds.control).map((k) => (
                    <option value={k} key={k}>
                      {kindLabels[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="full">
                Título
                <input name="title" maxLength={180} required />
              </label>
              <label className="full">
                Contexto y descripción
                <textarea name="context" maxLength={4000} required />
              </label>
              <label className="full">
                Alternativas consideradas
                <textarea name="alternatives" maxLength={4000} />
              </label>
              <label className="full">
                Impacto y próximas acciones
                <textarea name="impact" maxLength={4000} />
              </label>
              <label>
                Responsable
                <select name="ownerId" defaultValue={w.me.id}>
                  {w.users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Fecha objetivo
                <DateField label="Fecha objetivo" name="dueDate" defaultValue={w.today} required />
              </label>
              <label>
                Prioridad / severidad
                <select name="severity">
                  {['MEDIA', 'ALTA', 'BAJA'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <div className="modal-footer">
              <button type="button" className="button secondary" onClick={() => setForm(false)}>
                Cancelar
              </button>
              <button className="button primary" disabled={busy}>
                {busy ? 'Guardando…' : 'Guardar registro'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
