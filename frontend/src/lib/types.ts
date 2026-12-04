export type Status = 'PLANIFICADO' | 'EN_CURSO' | 'EN_RIESGO' | 'PAUSADO' | 'FINALIZADO';
export interface Project {
  id: number;
  code: string;
  name: string;
  description: string;
  department_id: number;
  department: string;
  owner_id: number;
  owner: string;
  priority: string;
  status: Status;
  start_date: string;
  end_date: string;
  budget: number;
  spent: number;
  progress: number;
  version: number;
  strategic_goal: string;
  program: string;
}
export interface User {
  id: number;
  name: string;
  role: string;
  department_id: number;
  username?: string;
  photo_version?: number;
  has_photo?: boolean;
}
export interface Preferences {
  theme: 'light' | 'dark' | 'system';
  nav_collapsed: boolean;
  nav_groups: string;
  milestone_alerts: boolean;
  change_alerts: boolean;
}
export interface Task {
  id: number;
  project_id: number;
  phase_id: number;
  parent_id: number | null;
  name: string;
  owner_id: number;
  owner: string;
  start_date: string;
  end_date: string;
  progress: number;
  effort: number;
  status: TaskStatus;
  priority: string;
  actual_start: string | null;
  actual_end: string | null;
}
export interface Milestone {
  id: number;
  project_id: number;
  project: string;
  name: string;
  due_date: string;
  completed: boolean;
}
export interface Resource {
  id: number;
  user_id: number;
  name: string;
  department_id: number;
  department: string;
  speciality: string;
  weekly_capacity: number;
}
export interface Assignment {
  id: number;
  resource_id: number;
  project_id: number;
  hours: number;
  start_date: string;
  end_date: string;
}
export interface Baseline {
  id: number;
  project_id: number;
  name: string;
  created_at: string;
  budget: number;
  start_date: string;
  end_date: string;
  progress: number;
}
export interface Workspace {
  preferences: Preferences;
  me: User;
  governance: GovernanceEntry[];
  favorites: { project_id: number }[];
  users: User[];
  departments: { id: number; name: string }[];
  projects: Project[];
  tasks: Task[];
  phases: { id: number; project_id: number; name: string; position: number }[];
  dependencies: { predecessor_id: number; successor_id: number }[];
  milestones: Milestone[];
  resources: Resource[];
  assignments: Assignment[];
  raci: { project_id: number; user_id: number; responsibility: string }[];
  baselines: Baseline[];
  baselineTasks: {
    baseline_id: number;
    task_id: number;
    start_date: string;
    end_date: string;
    effort: number;
  }[];
  changes: {
    id: number;
    project_id: number;
    title: string;
    reason: string;
    scope_impact: string;
    time_impact: number;
    budget_impact: number;
    owner_id: number | null;
    resolution: string;
    status: string;
    author: string;
    created_at: string;
  }[];
  audit: {
    id: number;
    actor: string;
    action: string;
    entity: string;
    entity_id: number;
    detail: string;
    created_at: string;
  }[];
  reports: { id: number; project_id: number; summary: string; created_at: string }[];
  today: string;
}
export interface Filters {
  mine?: boolean;
  recordStatus?: string;
  search: string;
  owner: string;
  department: string;
  project: string;
  priority: string;
  status: string;
  from: string;
  to: string;
}

export interface ModuleProps {
  recordStatus?: string;
  setRecordStatus?: (status: string) => void;
  persist?: (path: string, method: string, body?: unknown) => Promise<void>;
  w: Workspace;
  projects: Project[];
  open: (p: Project) => void;
  create: (kind: FormKind, p?: Project) => void;
  save: (path: string, method: string, body?: unknown) => Promise<void>;
  canWrite: boolean;
}

export type FormKind =
  | 'project'
  | 'task'
  | 'milestone'
  | 'assignment'
  | 'dependency'
  | 'baseline'
  | 'change'
  | 'report'
  | 'raci';

export type TaskStatus = 'PENDIENTE' | 'EN_EJECUCION' | 'EN_REVISION' | 'BLOQUEADO' | 'COMPLETADO';
export interface GovernanceEntry {
  id: number;
  project_id: number;
  kind: string;
  title: string;
  context: string;
  alternatives: string;
  impact: string;
  owner_id: number;
  owner: string;
  due_date: string;
  severity: string;
  status: string;
  created_at: string;
}
