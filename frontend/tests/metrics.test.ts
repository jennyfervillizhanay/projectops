import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { load, planned, projectPlanned } from '../src/lib/metrics.ts';
import type { Assignment, Project, Workspace } from '../src/lib/types.ts';

test('la carga semanal usa coincidencias, no la suma de periodos disjuntos', () => {
  const assignments: Assignment[] = [
    {
      id: 1,
      resource_id: 1,
      project_id: 1,
      hours: 30,
      start_date: '2026-12-01',
      end_date: '2026-12-03',
    },
    {
      id: 2,
      resource_id: 1,
      project_id: 2,
      hours: 20,
      start_date: '2026-12-04',
      end_date: '2026-12-10',
    },
  ];
  assert.equal(load(assignments, 1, '2026-12-01', '2026-12-10'), 30);
  assert.equal(
    load(
      [...assignments, { ...assignments[1], start_date: '2026-12-03' }],
      1,
      '2026-12-01',
      '2026-12-10',
    ),
    50,
  );
  assert.equal(load(assignments, 2, '2026-12-01'), 0);
});
test('el plan incluye ambos extremos y limita los valores al intervalo 0–100', () => {
  assert.equal(planned('2026-12-01', '2026-12-10', '2026-12-05'), 50);
  assert.equal(planned('2026-12-01', '2026-12-10', '2026-11-30'), 0);
  assert.equal(planned('2026-12-01', '2026-12-01', '2026-12-01'), 100);
});
test('una replanificación conserva la referencia de la última línea base', () => {
  const project = { id: 1, start_date: '2026-12-01', end_date: '2026-12-20' } as Project;
  const w = {
    today: '2026-12-05',
    baselines: [
      { id: 2, project_id: 1 },
      { id: 1, project_id: 1 },
    ],
    baselineTasks: [
      { baseline_id: 2, task_id: 1, start_date: '2026-12-01', end_date: '2026-12-10', effort: 10 },
      { baseline_id: 2, task_id: 2, start_date: '2026-12-06', end_date: '2026-12-10', effort: 30 },
    ],
    tasks: [],
  } as unknown as Workspace;
  assert.equal(projectPlanned(project, w), 12.5);
});
