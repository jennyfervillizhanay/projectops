import {
  BriefcaseBusiness,
  ChartGantt,
  ChartNoAxesCombined,
  Flag,
  FolderKanban,
  LayoutDashboard,
  UsersRound,
  Wallet,
} from 'lucide-react';
export const nav = [
  { path: '/', label: 'Vista general', icon: LayoutDashboard },
  { path: '/portafolio', label: 'Portafolio', icon: BriefcaseBusiness },
  { path: '/proyectos', label: 'Proyectos', icon: FolderKanban },
  { path: '/planificacion', label: 'Planificación', icon: ChartGantt },
  { path: '/recursos', label: 'Recursos', icon: UsersRound },
  { path: '/hitos', label: 'Hitos y entregables', icon: Flag },
  { path: '/presupuesto', label: 'Presupuesto', icon: Wallet },
  { path: '/informes', label: 'Informes', icon: ChartNoAxesCombined },
];
