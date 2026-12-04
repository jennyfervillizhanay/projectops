import type { Assignment, Project, Workspace } from './types';
export const money = (n: number) =>
  new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(n);
export const compactMoney = (n: number) =>
  new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(n);
export const number = (n: number, digits = 0) =>
  new Intl.NumberFormat('es-ES', { maximumFractionDigits: digits }).format(n);
export const date = (s: string) =>
  new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(s + 'T12:00:00'));
export const initials = (s: string) =>
  s
    .split(' ')
    .map((v) => v[0])
    .slice(0, 2)
    .join('');
export const labels: Record<string, string> = {
  EN_EJECUCION: 'En ejecución',
  EN_REVISION: 'En revisión',
  BLOQUEADO: 'Bloqueado',
  COMPLETADO: 'Completado',
  ABIERTO: 'Abierto',
  RESUELTO: 'Resuelto',
  CANCELADO: 'Cancelado',
  PLANIFICADO: 'Planificado',
  EN_CURSO: 'En curso',
  EN_RIESGO: 'En riesgo',
  PAUSADO: 'Pausado',
  FINALIZADO: 'Finalizado',
  ALTA: 'Alta',
  MEDIA: 'Media',
  BAJA: 'Baja',
  PENDIENTE: 'Pendiente',
  APROBADO: 'Aprobado',
  RECHAZADO: 'Rechazado',
  ADMIN: 'Administrador',
  PMO: 'Responsable de PMO',
  MANAGER: 'Jefe de proyecto',
  VIEWER: 'Consulta',
};
const day = (s: string) => Date.parse(s + 'T12:00:00Z') / 86400000;
export const duration = (a: string, b: string) => day(b) - day(a) + 1;
export function planned(start: string, end: string, today: string) {
  return Math.max(0, Math.min(100, ((day(today) - day(start) + 1) / duration(start, end)) * 100));
}
export function projectPlanned(p: Project, w: Workspace, asOf = w.today) {
  const baseline = w.baselines.find((b) => b.project_id === p.id);
  const tasks = baseline
    ? w.baselineTasks.filter((t) => t.baseline_id === baseline.id)
    : w.tasks.filter((t) => t.project_id === p.id);
  const effort = tasks.reduce((s, t) => s + Number(t.effort), 0);
  return effort
    ? tasks.reduce((s, t) => s + planned(t.start_date, t.end_date, asOf) * Number(t.effort), 0) /
        effort
    : planned(p.start_date, p.end_date, asOf);
}
export function load(assignments: Assignment[], resourceId: number, from: string, to = from) {
  const events = new Map<string, number>();
  for (const a of assignments.filter(
    (a) => a.resource_id === resourceId && a.start_date <= to && a.end_date >= from,
  )) {
    const start = a.start_date < from ? from : a.start_date;
    events.set(start, (events.get(start) || 0) + Number(a.hours));
    const end = new Date((day(a.end_date) + 1) * 86400000).toISOString().slice(0, 10);
    events.set(end, (events.get(end) || 0) - Number(a.hours));
  }
  let current = 0,
    peak = 0;
  for (const [, delta] of [...events].sort((a, b) => a[0].localeCompare(b[0]))) {
    current += delta;
    peak = Math.max(peak, current);
  }
  return peak;
}
export function csv(name: string, rows: (string | number)[][]) {
  const content =
    '\uFEFF' +
    rows
      .map((row) =>
        row
          .map(
            (v) =>
              '"' +
              String(v)
                .replace(/^\s*[=+@\-]/, "'$&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(';'),
      )
      .join('\r\n');
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name + '.csv';
  a.click();
  URL.revokeObjectURL(url);
}
