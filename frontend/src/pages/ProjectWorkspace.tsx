import { useParams } from 'react-router-dom';
import { ProjectDetail } from '../components/ProjectDetail';
import { Empty } from '../components/ui';
import type { ModuleProps, Task } from '../lib/types';
export function ProjectWorkspace({
  w,
  projects,
  create,
  save,
  persist,
  editTask,
}: ModuleProps & { editTask: (t: Task) => void }) {
  const { id } = useParams();
  const p = projects.find((p) => p.id === Number(id));
  if (!p) return <Empty text="Proyecto no encontrado o excluido por los filtros." />;
  return (
    <ProjectDetail
      standalone
      p={p}
      w={w}
      create={create}
      save={save}
      persist={persist}
      editTask={editTask}
      onClose={() => {}}
    />
  );
}
