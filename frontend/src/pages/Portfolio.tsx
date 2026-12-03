import { Avatar, Badge, Empty, Progress } from '../components/ui';
import { date, money, number, projectPlanned } from '../lib/metrics';
import type { ModuleProps as Props } from '../lib/types';

export function Portfolio({ w, projects, open }: Props) {
  const budget = projects.reduce((s, p) => s + Number(p.budget), 0);
  return (
    <>
      <div className="portfolio-heading">
        <div className="eyebrow">VISIÓN ESTRATÉGICA</div>
        <h2>
          Una perspectiva compartida.
          <br />
          <span>Cada proyecto, en su contexto.</span>
        </h2>
        <div className="portfolio-totals">
          <div>
            <strong>{projects.length}</strong>
            <span>iniciativas</span>
          </div>
          <div>
            <strong>{money(budget)}</strong>
            <span>inversión aprobada</span>
          </div>
        </div>
      </div>
      <div className="project-cards">
        {projects.map((p) => (
          <button className="project-card" key={p.id} onClick={() => open(p)}>
            <div className="project-card-top">
              <span className={'project-symbol tone-' + (p.id % 4)}>{p.name[0]}</span>
              <Badge value={p.status} />
            </div>
            <small>
              {p.code} / {p.department}
            </small>
            <h3>{p.name}</h3>
            <p>{p.description}</p>
            <div className="card-progress">
              <div>
                <span>Avance real</span>
                <b>{number(Number(p.progress))} %</b>
              </div>
              <Progress value={Number(p.progress)} />
              <small>{number(projectPlanned(p, w))} % planificado</small>
            </div>
            <div className="card-footer">
              <span className="person">
                <Avatar name={p.owner} small />
                {p.owner}
              </span>
              <span>{date(p.end_date)}</span>
            </div>
          </button>
        ))}
      </div>
      {!projects.length && <Empty />}
    </>
  );
}
