import { Moon, SlidersHorizontal, Sun, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Avatar, Panel } from '../components/ui';
import { labels } from '../lib/metrics';
import type { Workspace } from '../lib/types';

export function Settings({
  w,
  theme,
  toggleTheme,
  preference,
  setPreference,
}: {
  w: Workspace;
  theme: string;
  toggleTheme: () => void;
  preference: import('../hooks/useTheme').ThemePreference;
  setPreference: (p: import('../hooks/useTheme').ThemePreference) => void;
}) {
  const [search, setSearch] = useState('');
  return (
    <div className="settings-grid">
      <Panel title="Preferencias del espacio">
        <div className="setting-row">
          <div>
            <h3>Apariencia</h3>
            <p>Elige la presentación que mejor se adapte a tu entorno.</p>
          </div>
          <select
            aria-label="Preferencia de tema"
            value={preference}
            onChange={(e) =>
              setPreference(e.target.value as import('../hooks/useTheme').ThemePreference)
            }
          >
            <option value="light">Claro</option>
            <option value="dark">Oscuro</option>
            <option value="system">Sistema</option>
          </select>
          <button className="button secondary" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}Tema{' '}
            {theme === 'dark' ? 'claro' : 'oscuro'}
          </button>
        </div>
        <div className="setting-row">
          <div>
            <h3>Región y moneda</h3>
            <p>Español de España · EUR · Europe/Madrid · 24 horas</p>
          </div>
          <SlidersHorizontal size={20} />
        </div>
        <div className="setting-row">
          <div>
            <h3>Entorno de demostración</h3>
            <p>Todos los nombres, proyectos e importes son sintéticos.</p>
          </div>
          <TriangleAlert size={20} />
        </div>
      </Panel>
      <Panel
        title="Directorio y permisos"
        action={
          <input
            aria-label="Buscar personas"
            placeholder="Buscar personas…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        }
      >
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Persona</th>
                <th>Rol</th>
                <th>Departamento</th>
              </tr>
            </thead>
            <tbody>
              {w.users
                .filter((u) =>
                  (u.name + ' ' + labels[u.role]).toLowerCase().includes(search.toLowerCase()),
                )
                .map((u) => (
                  <tr key={u.id}>
                    <td>
                      <span className="person">
                        <Avatar name={u.name} small />
                        {u.name}
                      </span>
                    </td>
                    <td>{labels[u.role]}</td>
                    <td>{w.departments.find((d) => d.id === u.department_id)?.name}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <p className="form-hint padded">
          Administrador y PMO gestionan el portafolio. Los jefes de proyecto editan sus proyectos.
          Consulta tiene acceso de lectura. La autorización se comprueba en el servidor.
        </p>
      </Panel>
    </div>
  );
}
