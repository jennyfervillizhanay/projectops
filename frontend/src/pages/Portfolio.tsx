import { ChartGantt, Columns3, LayoutGrid, List } from 'lucide-react';
import { useState } from 'react';
import { ProjectCard } from '../components/ProjectCard';
import { Empty, Panel } from '../components/ui';
import { date } from '../lib/metrics';
import { projectBody } from '../lib/product';
import type { ModuleProps, Project } from '../lib/types';
import { ProjectTable } from './Overview';
export function Portfolio({ w, projects, open, save, canWrite }: ModuleProps) {
  const [view, setView] = useState('cards'),
    [group, setGroup] = useState('none'),
    [sort, setSort] = useState('priority');
  const sorted = [...projects].sort((a, b) =>
    sort === 'date'
      ? a.end_date.localeCompare(b.end_date)
      : sort === 'name'
        ? a.name.localeCompare(b.name)
        : ['ALTA', 'MEDIA', 'BAJA'].indexOf(a.priority) -
          ['ALTA', 'MEDIA', 'BAJA'].indexOf(b.priority),
  );
  const groups =
    group === 'none'
      ? ['Portafolio completo']
      : [...new Set(sorted.map((p) => (group === 'department' ? p.department : p.program)))];
  const favorite = (p: Project) =>
    void save(
      '/favorites/' + p.id,
      w.favorites.some((f) => f.project_id === p.id) ? 'DELETE' : 'POST',
    );
  return (
    <>
      <div className="view-toolbar">
        <div className="segmented">
          {[
            { id: 'cards', label: 'Tarjetas', icon: LayoutGrid },
            { id: 'table', label: 'Tabla', icon: List },
            { id: 'kanban', label: 'Kanban', icon: Columns3 },
            { id: 'timeline', label: 'Cronograma', icon: ChartGantt },
          ].map((v) => (
            <button
              key={v.id}
              className={view === v.id ? 'selected' : ''}
              onClick={() => setView(v.id)}
            >
              <v.icon size={16} />
              {v.label}
            </button>
          ))}
        </div>
        <div className="actions">
          <select
            aria-label="Agrupar portafolio"
            value={group}
            onChange={(e) => setGroup(e.target.value)}
          >
            <option value="none">Sin agrupar</option>
            <option value="department">Por departamento</option>
            <option value="program">Por programa</option>
          </select>
          <select
            aria-label="Ordenar portafolio"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="priority">Prioridad</option>
            <option value="date">Fecha objetivo</option>
            <option value="name">Nombre</option>
          </select>
        </div>
      </div>
      {view === 'table' ? (
        <Panel title="Seguimiento del portafolio">
          <ProjectTable projects={sorted} open={open} />
        </Panel>
      ) : view === 'kanban' ? (
        <div className="kanban portfolio-kanban">
          {[
            { id: 'PLANIFICADO', label: 'Planificados' },
            { id: 'EN_CURSO', label: 'En ejecución' },
            { id: 'PAUSADO', label: 'Pausados' },
            { id: 'FINALIZADO', label: 'Cerrados' },
          ].map((column) => (
            <section
              className="kanban-column"
              key={column.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const p = projects.find((p) => p.id === Number(e.dataTransfer.getData('project')));
                if (p && canWrite)
                  void save('/projects/' + p.id, 'PUT', { ...projectBody(p), status: column.id });
              }}
            >
              <h2>
                {column.label}
                <span>
                  {
                    sorted.filter(
                      (p) => (p.status === 'EN_RIESGO' ? 'EN_CURSO' : p.status) === column.id,
                    ).length
                  }
                </span>
              </h2>
              {sorted
                .filter((p) => (p.status === 'EN_RIESGO' ? 'EN_CURSO' : p.status) === column.id)
                .map((p) => (
                  <div
                    draggable={canWrite}
                    onDragStart={(e) => e.dataTransfer.setData('project', String(p.id))}
                    key={p.id}
                  >
                    <ProjectCard p={p} w={w} open={open} favorite={favorite} />
                  </div>
                ))}
            </section>
          ))}
        </div>
      ) : view === 'timeline' ? (
        <Panel title="Cronograma de portafolio">
          <div className="portfolio-timeline">
            {sorted.map((p) => {
              const start = Math.min(...sorted.map((p) => Date.parse(p.start_date))),
                end = Math.max(...sorted.map((p) => Date.parse(p.end_date))),
                length = Math.max(86400000, end - start);
              return (
                <div key={p.id}>
                  <button onClick={() => open(p)}>
                    {p.code}
                    <b>{p.name}</b>
                  </button>
                  <div>
                    <span
                      className={
                        'portfolio-bar ' + ((p.id - 1) % 7 >= 0 ? 'color-' + ((p.id - 1) % 7) : '')
                      }
                      style={{
                        marginLeft: ((Date.parse(p.start_date) - start) / length) * 70 + '%',
                        width:
                          Math.max(
                            3,
                            ((Date.parse(p.end_date) - Date.parse(p.start_date)) / length) * 70,
                          ) + '%',
                      }}
                    >
                      {date(p.start_date)} — {date(p.end_date)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      ) : (
        groups.map((g) => (
          <section className="portfolio-group" key={g}>
            <h2>
              {g}
              <span>
                {
                  sorted.filter(
                    (p) =>
                      group === 'none' || (group === 'department' ? p.department : p.program) === g,
                  ).length
                }{' '}
                proyectos
              </span>
            </h2>
            <div className="project-cards">
              {sorted
                .filter(
                  (p) =>
                    group === 'none' || (group === 'department' ? p.department : p.program) === g,
                )
                .map((p) => (
                  <ProjectCard key={p.id} p={p} w={w} open={open} favorite={favorite} />
                ))}
            </div>
          </section>
        ))
      )}
      {!projects.length && <Empty />}
    </>
  );
}
