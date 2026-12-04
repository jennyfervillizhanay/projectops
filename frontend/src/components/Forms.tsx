import { useState, type FormEvent, type ReactNode } from 'react';
import { labels } from '../lib/metrics';
import type { FormKind, Project, Task, Workspace } from '../lib/types';
import { DateField } from './DateField';
import { Modal } from './ui';
export type { FormKind } from '../lib/types';
export function Editor({
  kind,
  w,
  project,
  task,
  onClose,
  onSave,
}: {
  kind: FormKind;
  w: Workspace;
  project?: Project;
  task?: Task;
  onClose: () => void;
  onSave: (path: string, method: string, body: unknown) => Promise<void>;
}) {
  const [dirty, setDirty] = useState(false);
  const close = () => {
    if (!dirty || confirm('¿Descartar los cambios sin guardar?')) onClose();
  };
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [projectId, setProjectId] = useState(
      task?.project_id ||
        project?.id ||
        w.projects.find(
          (p) => p.status !== 'FINALIZADO' && (w.me.role !== 'MANAGER' || p.owner_id === w.me.id),
        )?.id ||
        0,
    );
  const titles: Record<FormKind, string> = {
    project: project ? 'Editar proyecto' : 'Nuevo proyecto',
    task: task ? 'Editar actividad' : 'Nueva actividad',
    milestone: 'Nuevo hito',
    assignment: 'Asignar recurso',
    dependency: 'Añadir dependencia',
    baseline: 'Guardar línea base',
    change: 'Solicitar cambio',
    report: 'Publicar informe de estado',
    raci: 'Asignar responsabilidad RACI',
  };
  const p = w.projects.find((p) => p.id === projectId);
  const field = (
    label: string,
    name: string,
    type = 'text',
    value: string | number = '',
    extra: Record<string, unknown> = {},
  ) => (
    <label>
      {label}
      {type === 'date' ? (
        <DateField name={name} label={label} defaultValue={String(value)} required />
      ) : (
        <input name={name} type={type} defaultValue={value} required {...extra} />
      )}
    </label>
  );
  const select = (
    label: string,
    name: string,
    options: { id: string | number; name: string }[],
    value: string | number = '',
    onChange?: (v: string) => void,
  ) => (
    <label>
      {label}
      <select
        name={name}
        defaultValue={value}
        onChange={(e) => onChange?.(e.target.value)}
        required={name !== 'parentId'}
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
    </label>
  );
  const projectSelect = select(
    'Proyecto',
    'projectId',
    w.projects.filter(
      (p) => p.status !== 'FINALIZADO' && (w.me.role !== 'MANAGER' || p.owner_id === w.me.id),
    ),
    projectId,
    (v) => setProjectId(Number(v)),
  );
  const people = w.users.map((u) => ({ id: u.id, name: u.name }));
  let content: ReactNode;
  if (kind === 'project')
    content = (
      <>
        {field('Nombre del proyecto', 'name', 'text', project?.name || '', { maxLength: 150 })}
        <label className="full">
          Descripción
          <textarea name="description" defaultValue={project?.description || ''} maxLength={5000} />
        </label>
        {field('Programa', 'program', 'text', project?.program || 'Modernización tecnológica', {
          maxLength: 100,
        })}
        {field(
          'Alineación estratégica',
          'strategicGoal',
          'text',
          project?.strategic_goal || 'Eficiencia operativa',
          { maxLength: 200 },
        )}
        {select('Departamento', 'departmentId', w.departments, project?.department_id || 1)}
        {select('Responsable', 'ownerId', people, project?.owner_id || w.me.id)}
        {select(
          'Prioridad',
          'priority',
          ['ALTA', 'MEDIA', 'BAJA'].map((id) => ({ id, name: labels[id] })),
          project?.priority || 'MEDIA',
        )}
        {select(
          'Estado',
          'status',
          Object.entries(labels)
            .filter(([id]) =>
              ['PLANIFICADO', 'EN_CURSO', 'EN_RIESGO', 'PAUSADO', 'FINALIZADO'].includes(id),
            )
            .map(([id, name]) => ({ id, name })),
          project?.status || 'PLANIFICADO',
        )}
        {field('Fecha de inicio', 'startDate', 'date', project?.start_date || w.today)}
        {field('Fecha de fin', 'endDate', 'date', project?.end_date || w.today)}
        {field('Presupuesto (€)', 'budget', 'number', project?.budget || 0, {
          min: 0,
          step: '0.01',
        })}
        {field('Gasto ejecutado (€)', 'spent', 'number', project?.spent || 0, {
          min: 0,
          step: '0.01',
        })}
      </>
    );
  else if (kind === 'task')
    content = (
      <>
        {projectSelect}
        {field('Nombre de la actividad', 'name', 'text', task?.name || '', { maxLength: 150 })}
        {select(
          'Fase',
          'phaseId',
          w.phases.filter((f) => f.project_id === projectId),
          task?.phase_id,
        )}
        {select('Responsable', 'ownerId', people, task?.owner_id || p?.owner_id)}
        {select(
          'Tarea padre EDT',
          'parentId',
          [
            { id: '', name: 'Sin padre · nivel raíz' },
            ...w.tasks.filter(
              (t) => t.project_id === projectId && !t.parent_id && t.id !== task?.id,
            ),
          ],
          task?.parent_id || '',
        )}
        {field('Esfuerzo estimado (h)', 'effort', 'number', task?.effort || 40, {
          min: 0.01,
          step: 0.01,
        })}
        {field('Inicio', 'startDate', 'date', task?.start_date || p?.start_date)}
        {field('Fin', 'endDate', 'date', task?.end_date || p?.end_date)}
        {select(
          'Prioridad de la tarea',
          'priority',
          ['ALTA', 'MEDIA', 'BAJA'].map((id) => ({ id, name: labels[id] })),
          task?.priority || 'MEDIA',
        )}
        {field('Avance real (%)', 'progress', 'number', task?.progress || 0, { min: 0, max: 100 })}
      </>
    );
  else if (kind === 'milestone')
    content = (
      <>
        {projectSelect}
        {field('Nombre del hito', 'name', 'text', '', { maxLength: 150 })}
        {field('Fecha comprometida', 'dueDate', 'date', p?.end_date)}
      </>
    );
  else if (kind === 'assignment')
    content = (
      <>
        {projectSelect}
        {select('Recurso', 'resourceId', w.resources)}
        {field('Horas por semana', 'hours', 'number', 16, { min: 0.01, max: 168, step: 0.01 })}
        {field('Desde', 'startDate', 'date', p?.start_date)}
        {field('Hasta', 'endDate', 'date', p?.end_date)}
        <label className="checkbox full">
          <input name="allowOverallocation" type="checkbox" /> Autorizar sobreasignación y registrar
          la excepción
        </label>
      </>
    );
  else if (kind === 'dependency')
    content = (
      <>
        {projectSelect}
        {select(
          'Actividad predecesora',
          'predecessorId',
          w.tasks.filter((t) => t.project_id === projectId),
        )}
        {select(
          'Actividad sucesora',
          'successorId',
          w.tasks.filter((t) => t.project_id === projectId),
        )}
        <p className="form-hint full">
          Relación fin a inicio. La sucesora comienza después de la predecesora. Se validan los
          ciclos en el servidor.
        </p>
      </>
    );
  else if (kind === 'raci')
    content = (
      <>
        {projectSelect}
        {select('Persona', 'userId', people)}
        {select('Responsabilidad', 'responsibility', [
          { id: 'R', name: 'R · Responsable de ejecución' },
          { id: 'A', name: 'A · Responsable final' },
          { id: 'C', name: 'C · Consultado' },
          { id: 'I', name: 'I · Informado' },
        ])}
      </>
    );
  else
    content = (
      <>
        {projectSelect}
        {kind === 'change' ? (
          <>
            {field('Título del cambio', 'title', 'text', '', { maxLength: 180 })}
            {field('Impacto temporal (días)', 'timeImpact', 'number', 0, { step: 1 })}
            {field('Impacto presupuestario (€)', 'budgetImpact', 'number', 0, { step: '0.01' })}
            {select('Responsable del cambio', 'ownerId', people, p?.owner_id || w.me.id)}
            <label className="full">
              Impacto en alcance
              <textarea name="scopeImpact" maxLength={4000} />
            </label>
            <label className="full">
              Justificación
              <textarea name="reason" required maxLength={4000} />
            </label>
          </>
        ) : kind === 'baseline' ? (
          field('Nombre de la línea base', 'text', 'text', 'Revisión de planificación', {
            maxLength: 100,
          })
        ) : (
          <label className="full">
            Resumen del estado, riesgos y próximos pasos
            <textarea name="text" required maxLength={4000} />
          </label>
        )}
      </>
    );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const raw = Object.fromEntries(new FormData(e.currentTarget));
    const body: Record<string, unknown> = { ...raw };
    for (const k of [
      'projectId',
      'departmentId',
      'ownerId',
      'phaseId',
      'resourceId',
      'userId',
      'hours',
      'effort',
      'progress',
      'budget',
      'spent',
      'predecessorId',
      'successorId',
      'timeImpact',
      'budgetImpact',
    ])
      if (k in body) body[k] = Number(body[k]);
    if ('parentId' in body) body.parentId = body.parentId ? Number(body.parentId) : null;
    body.allowOverallocation = raw.allowOverallocation === 'on';
    if (kind === 'project') body.version = project?.version || 0;
    if (kind === 'milestone') body.completed = false;
    const paths: Record<FormKind, string> = {
      project: '/projects' + (project ? '/' + project.id : ''),
      task: '/tasks' + (task ? '/' + task.id : ''),
      milestone: '/milestones',
      assignment: '/assignments',
      dependency: '/dependencies',
      baseline: `/projects/${projectId}/baseline`,
      change: `/projects/${projectId}/changes`,
      report: `/projects/${projectId}/reports`,
      raci: `/projects/${projectId}/raci`,
    };
    try {
      await onSave(
        paths[kind],
        (kind === 'project' && project) || (kind === 'task' && task) || kind === 'raci'
          ? 'PUT'
          : 'POST',
        body,
      );
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title={titles[kind]} onClose={close} drawer={kind === 'task'} locked={busy}>
      <form onSubmit={submit} onChange={() => setDirty(true)}>
        <div className="form-grid" key={kind + String(projectId)}>
          {content}
        </div>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <div className="modal-footer">
          <button type="button" className="button secondary" disabled={busy} onClick={close}>
            Cancelar
          </button>
          <button className="button primary" disabled={busy}>
            {busy ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
