import { Flag, FolderKanban, ListTodo, Search, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { nav } from '../lib/navigation';
import type { Project, Task, Workspace } from '../lib/types';
import { Empty, Modal } from './ui';
export function CommandPalette({
  w,
  open,
  task,
  onClose,
}: {
  w: Workspace;
  open: (p: Project) => void;
  task: (t: Task) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const text = query.toLowerCase();
  const results = [
    ...nav
      .filter((n) => n.label.toLowerCase().includes(text))
      .map((n) => ({
        id: n.path,
        label: n.label,
        meta: 'Navegación',
        icon: n.icon,
        run: () => navigate(n.path),
      })),
    ...w.projects
      .filter((p) => (p.name + ' ' + p.code).toLowerCase().includes(text))
      .map((p) => ({
        id: 'p' + p.id,
        label: p.name,
        meta: p.code,
        icon: FolderKanban,
        run: () => open(p),
      })),
    ...w.tasks
      .filter((t) => t.name.toLowerCase().includes(text))
      .map((t) => ({
        id: 't' + t.id,
        label: t.name,
        meta: 'T-' + t.id,
        icon: ListTodo,
        run: () => task(t),
      })),
    ...w.milestones
      .filter((m) => m.name.toLowerCase().includes(text))
      .map((m) => ({
        id: 'm' + m.id,
        label: m.name,
        meta: 'Hito',
        icon: Flag,
        run: () => open(w.projects.find((p) => p.id === m.project_id)!),
      })),
    ...w.resources
      .filter((r) => r.name.toLowerCase().includes(text))
      .map((r) => ({
        id: 'r' + r.id,
        label: r.name,
        meta: r.speciality,
        icon: UsersRound,
        run: () => navigate('/recursos'),
      })),
  ].slice(0, 20);
  return (
    <Modal title="Buscar en ProjectOps" onClose={onClose}>
      <div className="command-search">
        <Search size={20} />
        <input
          autoFocus
          aria-label="Búsqueda global"
          placeholder="Proyectos, tareas, hitos, personas o módulos…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <kbd>esc</kbd>
      </div>
      <div className="command-results">
        {results.map((r) => (
          <button
            key={r.id}
            onClick={() => {
              onClose();
              r.run();
            }}
          >
            <r.icon size={18} />
            <span>
              {r.label}
              <small>{r.meta}</small>
            </span>
          </button>
        ))}
        {!results.length && <Empty text="No se han encontrado coincidencias." />}
      </div>
      <div className="command-footer">Tab y Mayús + Tab para navegar · Intro para abrir</div>
    </Modal>
  );
}
