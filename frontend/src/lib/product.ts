import { ChartNoAxesCombined, Cloud, Code2, Layers3, Network, Workflow } from 'lucide-react';
import { projectPlanned } from './metrics';
import type { Project, Workspace } from './types';
export const projectIcons = [Cloud, Code2, Layers3, Network, Workflow, ChartNoAxesCombined];
export const projectTone = (id: number) => 'color-' + ((id - 1) % 7);
export function health(p: Project, w: Workspace) {
  if (p.status === 'FINALIZADO') return { label: 'Completado', level: 'healthy' };
  const deviation = Number(p.progress) - projectPlanned(p, w);
  if (
    Number(p.spent) > Number(p.budget) ||
    p.end_date < w.today ||
    deviation < -20 ||
    w.governance.some(
      (g) => g.project_id === p.id && g.status === 'ABIERTO' && g.kind === 'BLOQUEO',
    )
  )
    return { label: 'Requiere atención', level: 'critical' };
  if (deviation < -10 || p.status === 'EN_RIESGO')
    return { label: 'En observación', level: 'watch' };
  return { label: 'Según lo previsto', level: 'healthy' };
}
export function projectBody(p: Project) {
  return {
    name: p.name,
    description: p.description,
    departmentId: p.department_id,
    ownerId: p.owner_id,
    priority: p.priority,
    status: p.status,
    startDate: p.start_date,
    endDate: p.end_date,
    budget: Number(p.budget),
    spent: Number(p.spent),
    version: p.version,
    program: p.program,
    strategicGoal: p.strategic_goal,
  };
}
export const taskStates = [
  { id: 'PENDIENTE', label: 'Pendiente' },
  { id: 'EN_EJECUCION', label: 'En ejecución' },
  { id: 'EN_REVISION', label: 'En revisión' },
  { id: 'BLOQUEADO', label: 'Bloqueado' },
  { id: 'COMPLETADO', label: 'Completado' },
] as const;
export const kindLabels: Record<string, string> = {
  RIESGO: 'Riesgo',
  BLOQUEO: 'Bloqueo',
  DECISION: 'Decisión',
  COMITE: 'Comité',
  REVISION: 'Revisión',
};
