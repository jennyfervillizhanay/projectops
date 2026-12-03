import { Panel } from '../components/ui';
import type { ModuleProps as Props } from '../lib/types';
import { ProjectTable } from './Overview';

export function Projects({ projects, open }: Props) {
  return (
    <Panel
      title="Registro de proyectos"
      action={<span className="subtle">{projects.length} iniciativas</span>}
    >
      <ProjectTable projects={projects} open={open} />
    </Panel>
  );
}
