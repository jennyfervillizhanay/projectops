import { labels, projectPlanned } from './metrics';
import type { Filters, Project, Workspace } from './types';
export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
export function selectTasks(w: Workspace, projects: Project[], f: Filters) {
  const ids = new Set(projects.map((p) => p.id)),
    search = normalize(f.search);
  return w.tasks.filter((t) => {
    const p = projects.find((p) => p.id === t.project_id);
    return (
      ids.has(t.project_id) &&
      (!f.mine || t.owner_id === w.me.id) &&
      normalize([t.name, 'T-' + t.id, t.owner, p?.name, p?.code].join(' ')).includes(search) &&
      (!f.owner || t.owner_id === Number(f.owner)) &&
      (!f.status || t.status === f.status) &&
      (!f.priority || t.priority === f.priority) &&
      (!f.from || t.end_date >= f.from) &&
      (!f.to || t.start_date <= f.to)
    );
  });
}
export type Value = string | number | Date;
export type Column = {
  name: string;
  type?: 'money' | 'percent' | 'date' | 'number';
  width?: number;
};
export interface Section {
  name: string;
  columns: Column[];
  rows: Value[][];
}
export interface ReportData {
  title: string;
  scope: string;
  issued: string;
  projects: number;
  budget: number;
  spent: number;
  sections: Section[];
}
export function reportData(
  w: Workspace,
  projects: Project[],
  f: Filters,
  path: string,
  title: string,
  recordStatus = '',
): ReportData {
  const ids = new Set(projects.map((p) => p.id)),
    pName = (id: number) => projects.find((p) => p.id === id)?.name || '',
    asDate = (s: string) => new Date(s + 'T12:00:00Z');
  const col = (name: string, type?: Column['type'], width?: number) => ({ name, type, width });
  const sections: Section[] = [];
  if (['/tareas', '/planificacion'].includes(path)) {
    const tasks =
      path === '/tareas'
        ? selectTasks(w, projects, f)
        : w.tasks.filter((t) => ids.has(t.project_id));
    sections.push({
      name: 'Planificación',
      columns: [
        col('ID'),
        col('Actividad', undefined, 38),
        col('Proyecto', undefined, 32),
        col('Responsable', undefined, 24),
        col('Estado'),
        col('Inicio', 'date'),
        col('Fin', 'date'),
        col('Avance', 'percent'),
        col('Esfuerzo h', 'number'),
      ],
      rows: tasks.map((t) => [
        'T-' + t.id,
        t.name,
        pName(t.project_id),
        t.owner,
        labels[t.status],
        asDate(t.start_date),
        asDate(t.end_date),
        Number(t.progress) / 100,
        Number(t.effort),
      ]),
    });
  } else if (path === '/recursos') {
    sections.push({
      name: 'Asignaciones',
      columns: [
        col('Persona', undefined, 25),
        col('Proyecto', undefined, 32),
        col('Inicio', 'date'),
        col('Fin', 'date'),
        col('Horas semanales', 'number'),
        col('Capacidad semanal', 'number'),
      ],
      rows: w.assignments
        .filter(
          (a) =>
            ids.has(a.project_id) &&
            (!f.from || a.end_date >= f.from) &&
            (!f.to || a.start_date <= f.to),
        )
        .map((a) => {
          const r = w.resources.find((r) => r.id === a.resource_id);
          return [
            r?.name || '',
            pName(a.project_id),
            asDate(a.start_date),
            asDate(a.end_date),
            Number(a.hours),
            Number(r?.weekly_capacity || 0),
          ];
        }),
    });
  } else if (['/hitos', '/calendario'].includes(path)) {
    sections.push({
      name: 'Hitos',
      columns: [
        col('Proyecto', undefined, 32),
        col('Hito o entregable', undefined, 40),
        col('Fecha', 'date'),
        col('Estado'),
      ],
      rows: w.milestones
        .filter(
          (m) =>
            ids.has(m.project_id) &&
            (!f.from || m.due_date >= f.from) &&
            (!f.to || m.due_date <= f.to) &&
            (!recordStatus ||
              recordStatus === 'all' ||
              (recordStatus === 'done'
                ? m.completed
                : recordStatus === 'late'
                  ? !m.completed && m.due_date < w.today
                  : !m.completed)),
        )
        .map((m) => [
          pName(m.project_id),
          m.name,
          asDate(m.due_date),
          m.completed ? 'Completado' : 'Pendiente',
        ]),
    });
  } else if (path === '/cambios') {
    sections.push({
      name: 'Cambios',
      columns: [
        col('Proyecto', undefined, 32),
        col('Solicitud', undefined, 42),
        col('Estado'),
        col('Impacto días', 'number'),
        col('Impacto EUR', 'money'),
        col('Resolución', undefined, 40),
      ],
      rows: w.changes
        .filter((c) => ids.has(c.project_id))
        .map((c) => [
          pName(c.project_id),
          c.title,
          labels[c.status] || c.status,
          Number(c.time_impact),
          Number(c.budget_impact),
          c.resolution,
        ]),
    });
  } else if (['/decisiones', '/riesgos', '/comites', '/control'].includes(path)) {
    const kinds: Record<string, string[]> = {
      '/decisiones': ['DECISION'],
      '/riesgos': ['RIESGO', 'BLOQUEO'],
      '/comites': ['COMITE', 'REVISION'],
      '/control': ['RIESGO', 'BLOQUEO', 'DECISION', 'COMITE', 'REVISION'],
    };
    sections.push({
      name: 'Gobernanza',
      columns: [
        col('Proyecto', undefined, 32),
        col('Registro', undefined, 40),
        col('Tipo'),
        col('Responsable', undefined, 24),
        col('Fecha', 'date'),
        col('Estado'),
        col('Impacto', undefined, 42),
      ],
      rows: w.governance
        .filter(
          (g) =>
            ids.has(g.project_id) &&
            kinds[path].includes(g.kind) &&
            (!recordStatus || g.status === recordStatus),
        )
        .map((g) => [
          pName(g.project_id),
          g.title,
          g.kind,
          g.owner,
          asDate(g.due_date),
          labels[g.status] || g.status,
          g.impact,
        ]),
    });
  } else {
    sections.push({
      name: path === '/presupuesto' ? 'Presupuestos' : 'Portafolio',
      columns: [
        col('Código'),
        col('Proyecto', undefined, 36),
        col('Responsable', undefined, 24),
        col('Estado'),
        col('Fin', 'date'),
        col('Real', 'percent'),
        col('Planificado', 'percent'),
        col('Aprobado', 'money'),
        col('Ejecutado', 'money'),
        col('Saldo', 'money'),
      ],
      rows: projects.map((p) => [
        p.code,
        p.name,
        p.owner,
        labels[p.status],
        asDate(p.end_date),
        Number(p.progress) / 100,
        projectPlanned(p, w) / 100,
        Number(p.budget),
        Number(p.spent),
        Number(p.budget) - Number(p.spent),
      ]),
    });
  }

  if (path === '/informes')
    sections.push({
      name: 'Informes de estado',
      columns: [
        col('Proyecto', undefined, 36),
        col('Emisión', 'date'),
        col('Resumen ejecutivo', undefined, 80),
      ],
      rows: w.reports
        .filter((r) => ids.has(r.project_id))
        .map((r) => [pName(r.project_id), new Date(r.created_at), r.summary]),
    });
  if (path === '/calendario') {
    const within = (start: string, end: string) =>
      (!f.from || end >= f.from) && (!f.to || start <= f.to);
    sections[0] = {
      name: 'Calendario',
      columns: [
        col('Tipo'),
        col('Proyecto', undefined, 32),
        col('Evento', undefined, 38),
        col('Inicio', 'date'),
        col('Fin', 'date'),
      ],
      rows: [
        ...w.milestones
          .filter((m) => ids.has(m.project_id) && within(m.due_date, m.due_date))
          .map((m) => [
            'Hito',
            pName(m.project_id),
            m.name,
            asDate(m.due_date),
            asDate(m.due_date),
          ]),
        ...w.tasks
          .filter((t) => ids.has(t.project_id) && within(t.start_date, t.end_date))
          .map((t) => [
            'Actividad',
            pName(t.project_id),
            t.name,
            asDate(t.start_date),
            asDate(t.end_date),
          ]),
        ...w.governance
          .filter(
            (g) =>
              ids.has(g.project_id) &&
              ['COMITE', 'REVISION'].includes(g.kind) &&
              within(g.due_date, g.due_date),
          )
          .map((g) => [
            g.kind === 'COMITE' ? 'Comité' : 'Revisión',
            pName(g.project_id),
            g.title,
            asDate(g.due_date),
            asDate(g.due_date),
          ]),
      ],
    };
  }
  const summaryProjects =
    path === '/tareas'
      ? projects.filter((p) => selectTasks(w, projects, f).some((t) => t.project_id === p.id))
      : projects;
  const filterLabels = [
    f.mine && 'Solo mis tareas',
    f.search && `Búsqueda: ${f.search}`,
    f.owner && `Responsable: ${w.users.find((u) => u.id === Number(f.owner))?.name}`,
    f.department &&
      `Departamento: ${w.departments.find((d) => d.id === Number(f.department))?.name}`,
    f.project && `Proyecto: ${pName(Number(f.project))}`,
    f.status && `Estado: ${labels[f.status]}`,
    f.priority && `Prioridad: ${labels[f.priority]}`,
    f.from && `Desde ${f.from}`,
    f.to && `Hasta ${f.to}`,
    recordStatus && `Registros: ${labels[recordStatus] || recordStatus}`,
  ]
    .filter(Boolean)
    .join(' · ');
  return {
    title,
    scope: filterLabels || 'Portafolio completo · Sin filtros',
    issued: new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid' }),
    projects: summaryProjects.length,
    budget: summaryProjects.reduce((s, p) => s + Number(p.budget), 0),
    spent: summaryProjects.reduce((s, p) => s + Number(p.spent), 0),
    sections,
  };
}
