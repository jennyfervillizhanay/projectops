import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar, Panel } from '../components/ui';
import { api } from '../lib/api';
import { labels } from '../lib/metrics';
import type { Preferences, User, Workspace } from '../lib/types';
export function Settings({
  w,
  updatePreferences,
}: {
  w: Workspace;
  updatePreferences: (p: Partial<Preferences>) => Promise<void>;
}) {
  const [category, setCategory] = useState('Apariencia'),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [search, setSearch] = useState('');
  const [directory, setDirectory] = useState<{
    users: User[];
    departments: Workspace['departments'];
  }>();
  const admin = ['ADMIN', 'PMO'].includes(w.me.role);
  useEffect(() => {
    if (category === 'Administración' && admin)
      void api<typeof directory>('/admin/directory')
        .then(setDirectory)
        .catch((e) => setError(e.message));
  }, [category, admin]);
  async function change(p: Partial<Preferences>) {
    setBusy(true);
    setError('');
    try {
      await updatePreferences(p);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const categories = [
    'Apariencia',
    'Idioma y región',
    'Notificaciones',
    'Cuenta y seguridad',
    ...(admin ? ['Administración'] : []),
    'Información del sistema',
  ];
  return (
    <div className="settings-layout">
      <nav className="settings-categories" aria-label="Categorías de configuración">
        {categories.map((c) => (
          <button
            key={c}
            className={category === c ? 'active' : ''}
            aria-current={category === c ? 'page' : undefined}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </nav>
      <div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {category === 'Apariencia' && (
          <Panel title="Apariencia">
            <div className="setting-row">
              <div>
                <h3>Tema</h3>
                <p>Claro, oscuro o según la apariencia de tu dispositivo.</p>
              </div>
              <select
                aria-label="Preferencia de tema"
                disabled={busy}
                value={w.preferences.theme}
                onChange={(e) => void change({ theme: e.target.value as Preferences['theme'] })}
              >
                <option value="light">Claro</option>
                <option value="dark">Oscuro</option>
                <option value="system">Sistema</option>
              </select>
            </div>
            <div className="setting-row">
              <div>
                <h3>Navegación lateral</h3>
                <p>La preferencia se conserva en tu cuenta.</p>
              </div>
              <label className="checkbox">
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={w.preferences.nav_collapsed}
                  onChange={(e) => void change({ nav_collapsed: e.target.checked })}
                />
                Contraer navegación
              </label>
            </div>
          </Panel>
        )}
        {category === 'Idioma y región' && (
          <Panel title="Idioma y región">
            <dl className="account-info">
              {[
                ['Idioma', 'Español de España'],
                ['Moneda', 'EUR · Euro'],
                ['Formato de fecha', 'DD/MM/AAAA'],
                ['Formato horario', '24 horas'],
                ['Zona horaria', 'Europe/Madrid'],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="padded form-hint">
              Configuración regional de esta instalación. No se ofrecen otros idiomas ni monedas.
            </p>
          </Panel>
        )}
        {category === 'Notificaciones' && (
          <Panel title="Notificaciones operativas">
            <div className="setting-row">
              <div>
                <h3>Hitos vencidos</h3>
                <p>Mostrar avisos de hitos pendientes fuera de plazo.</p>
              </div>
              <label className="checkbox">
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={w.preferences.milestone_alerts}
                  onChange={(e) => void change({ milestone_alerts: e.target.checked })}
                />
                Avisos de hitos
              </label>
            </div>
            <div className="setting-row">
              <div>
                <h3>Solicitudes de cambio</h3>
                <p>Mostrar solicitudes pendientes en el centro de seguimiento.</p>
              </div>
              <label className="checkbox">
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={w.preferences.change_alerts}
                  onChange={(e) => void change({ change_alerts: e.target.checked })}
                />
                Avisos de cambios
              </label>
            </div>
            <p className="padded form-hint">
              Avisos dentro de ProjectOps. No se envían correos ni notificaciones al sistema
              operativo.
            </p>
          </Panel>
        )}
        {category === 'Cuenta y seguridad' && (
          <Panel title="Cuenta y seguridad">
            <div className="setting-row">
              <div>
                <h3>Mi perfil</h3>
                <p>Datos personales, fotografía y contraseña de acceso.</p>
              </div>
              <Link className="button secondary" to="/perfil">
                Abrir mi perfil
              </Link>
            </div>
            <dl className="account-info">
              <div>
                <dt>Protección de la cuenta</dt>
                <dd>Sesión del servidor · 30 minutos de inactividad</dd>
              </div>
              <div>
                <dt>Recuperación de acceso</dt>
                <dd>Restablecimiento por la administración local</dd>
              </div>
            </dl>
          </Panel>
        )}
        {category === 'Administración' && admin && (
          <>
            <Panel
              title="Usuarios, roles y permisos"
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
                    {directory?.users
                      .filter((u) =>
                        (u.name + ' ' + labels[u.role])
                          .toLowerCase()
                          .includes(search.toLowerCase()),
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
                          <td>
                            {directory.departments.find((d) => d.id === u.department_id)?.name}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
              <p className="padded form-hint">
                Consulta administrativa. Los roles y las altas se gestionan fuera de esta interfaz.
                Ninguna persona puede elevar sus permisos desde su perfil.
              </p>
            </Panel>
            <Panel title="Organización y departamentos">
              <dl className="account-info">
                <div>
                  <dt>Organización</dt>
                  <dd>Oficina de proyectos · Instalación única</dd>
                </div>
                <div>
                  <dt>Departamentos</dt>
                  <dd>{w.departments.map((d) => d.name).join(' · ')}</dd>
                </div>
              </dl>
            </Panel>
          </>
        )}
        {category === 'Información del sistema' && (
          <Panel title="Información del sistema">
            <dl className="account-info">
              <div>
                <dt>Producto</dt>
                <dd>ProjectOps</dd>
              </div>
              <div>
                <dt>Versión</dt>
                <dd>1.0.0</dd>
              </div>
              <div>
                <dt>Entorno</dt>
                <dd>Demostración local · Portafolio inicial con datos sintéticos</dd>
              </div>
              <div>
                <dt>Persistencia</dt>
                <dd>PostgreSQL · Migraciones Flyway</dd>
              </div>
              <div>
                <dt>Documentación</dt>
                <dd>README.md · docs/arquitectura.md · docs/seguridad.md · docs/indicadores.md</dd>
              </div>
            </dl>
          </Panel>
        )}
      </div>
    </div>
  );
}
