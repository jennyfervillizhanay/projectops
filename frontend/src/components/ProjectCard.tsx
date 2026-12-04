import { CalendarDays, Flag, MoreHorizontal, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { date, labels, number } from '../lib/metrics';
import { health, projectIcons, projectTone } from '../lib/product';
import type { Project, Workspace } from '../lib/types';
import { ActionMenu } from './ActionMenu';
import { Avatar, Badge, Progress } from './ui';
export function ProjectCard({
  p,
  w,
  open,
  favorite,
}: {
  p: Project;
  w: Workspace;
  open: (p: Project) => void;
  favorite?: (p: Project) => void;
}) {
  const Icon = projectIcons[(p.id - 1) % projectIcons.length],
    h = health(p, w),
    members = w.users.filter((u) =>
      w.tasks.some((t) => t.project_id === p.id && t.owner_id === u.id),
    );
  const next = w.milestones.find((m) => m.project_id === p.id && !m.completed);
  return (
    <article className={'project-card ' + projectTone(p.id)}>
      <div className="project-card-top">
        <span className="project-icon">
          <Icon size={24} />
        </span>
        <div className="actions">
          {favorite && (
            <button
              className="icon-button"
              title="Guardar en favoritos"
              aria-label={'Favorito ' + p.name}
              aria-pressed={w.favorites.some((f) => f.project_id === p.id)}
              onClick={() => favorite(p)}
            >
              <Star
                size={16}
                fill={w.favorites.some((f) => f.project_id === p.id) ? 'currentColor' : 'none'}
              />
            </button>
          )}
          <ActionMenu
            label={'Acciones de ' + p.name}
            trigger={<MoreHorizontal size={19} />}
            className="icon-button"
          >
            <button onClick={() => open(p)}>Abrir panel de detalle</button>
            <Link to={'/proyectos/' + p.id}>Espacio del proyecto</Link>
          </ActionMenu>
        </div>
      </div>
      <button className="card-title-button" onClick={() => open(p)}>
        <small>
          {p.code} · {p.department}
        </small>
        <h3>{p.name}</h3>
      </button>
      <div className="card-status">
        <Badge value={p.status} />
        <span
          className={'health ' + h.level}
          title="Salud calculada a partir de desviaciones y bloqueos"
        >
          {h.label}
        </span>
      </div>
      <div className="card-progress">
        <div>
          <span>Avance real</span>
          <b>{number(Number(p.progress))} %</b>
        </div>
        <Progress value={Number(p.progress)} />
      </div>
      <div className="card-footer">
        <span>
          <CalendarDays size={14} />
          {date(p.end_date)}
        </span>
        <div className="avatar-stack">
          {members.slice(0, 3).map((u) => (
            <Avatar key={u.id} name={u.name} small />
          ))}
        </div>
      </div>
      <div className="card-next">
        <Flag size={13} />
        <span>{next ? next.name : 'Todos los hitos completados'}</span>
        <small>{labels[p.priority]}</small>
      </div>
    </article>
  );
}
