import { Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Panel } from '../components/ui';
import { csv, money, number } from '../lib/metrics';
import type { ModuleProps as Props } from '../lib/types';

export function Budget({ w, projects, open }: Props) {
  const total = projects.reduce((s, p) => s + Number(p.budget), 0),
    spent = projects.reduce((s, p) => s + Number(p.spent), 0);
  const data = projects.map((p) => ({
    name: p.name.split(' · ')[0],
    Aprobado: Number(p.budget),
    Ejecutado: Number(p.spent),
  }));
  return (
    <>
      <div className="metric-strip">
        <div>
          <span>Presupuesto aprobado</span>
          <strong>{money(total)}</strong>
        </div>
        <div>
          <span>Gasto ejecutado</span>
          <strong>{money(spent)}</strong>
        </div>
        <div>
          <span>Saldo disponible</span>
          <strong>{money(total - spent)}</strong>
        </div>
        <div>
          <span>Desviación sobre aprobado</span>
          <strong>{number(total ? ((spent - total) / total) * 100 : 0, 1)} %</strong>
        </div>
      </div>
      <Panel
        title="Inversión por iniciativa"
        action={
          <button
            className="button secondary"
            onClick={() =>
              csv('presupuestos', [
                ['Proyecto', 'Aprobado EUR', 'Ejecutado EUR', 'Saldo EUR'],
                ...projects.map((p) => [
                  p.name,
                  p.budget,
                  p.spent,
                  Number(p.budget) - Number(p.spent),
                ]),
              ])
            }
          >
            <Download size={16} />
            Exportar CSV
          </button>
        }
      >
        <div className="budget-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 15, left: 20, right: 25 }}>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} />
              <YAxis tickFormatter={(v) => v / 1000 + 'k €'} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(v) => money(Number(v))}
                contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)' }}
              />
              <Legend />
              <Bar
                isAnimationActive={false}
                dataKey="Aprobado"
                fill="#b4c8ce"
                radius={[4, 4, 0, 0]}
                maxBarSize={38}
              />
              <Bar
                isAnimationActive={false}
                dataKey="Ejecutado"
                fill="#245864"
                radius={[4, 4, 0, 0]}
                maxBarSize={38}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Proyecto</th>
                <th>Línea base</th>
                <th>Aprobado actual</th>
                <th>Ejecutado</th>
                <th>Saldo</th>
                <th>Desviación</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id}>
                  <td>
                    <button className="text-button" onClick={() => open(p)}>
                      {p.name}
                    </button>
                  </td>
                  <td>
                    {money(
                      Number(w.baselines.find((b) => b.project_id === p.id)?.budget || p.budget),
                    )}
                  </td>
                  <td>{money(Number(p.budget))}</td>
                  <td>{money(Number(p.spent))}</td>
                  <td>{money(Number(p.budget) - Number(p.spent))}</td>
                  <td className={Number(p.spent) > Number(p.budget) ? 'danger-text' : ''}>
                    {number(
                      Number(p.budget)
                        ? ((Number(p.spent) - Number(p.budget)) / Number(p.budget)) * 100
                        : 0,
                      1,
                    )}{' '}
                    %
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
