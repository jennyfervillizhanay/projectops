import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { Avatar, Panel } from '../components/ui';
import { api, uploadPhoto } from '../lib/api';
import { labels } from '../lib/metrics';
import type { Workspace } from '../lib/types';
import { useUnsavedChanges } from '../hooks/useUnsavedChanges';
interface PersonalProfile {
  username: string;
  first_name: string;
  last_name: string;
  name: string;
  email: string;
  job_title: string;
  department_id: number;
  role: string;
  has_photo: boolean;
  photo_version: number;
  session?: { createdAt: number; timeoutMinutes: number };
}
export function Profile({
  w,
  refresh,
  onPasswordChanged,
}: {
  w: Workspace;
  refresh: () => Promise<void>;
  onPasswordChanged: () => void;
}) {
  const [profile, setProfile] = useState<PersonalProfile>(),
    [dirty, setDirty] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [message, setMessage] = useState(''),
    [preview, setPreview] = useState<string>(),
    [file, setFile] = useState<File>();
  const photoInput = useRef<HTMLInputElement>(null);
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmation: '',
  });
  useUnsavedChanges(
    dirty ||
      Boolean(file) ||
      Boolean(passwords.currentPassword || passwords.newPassword || passwords.confirmation),
  );
  useEffect(() => {
    void api<PersonalProfile>('/profile')
      .then(setProfile)
      .catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    if (!file) {
      setPreview(undefined);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  async function operation(work: () => Promise<void>, success: string) {
    if (busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await work();
      setMessage(success);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!profile) return;
    await operation(async () => {
      await api('/profile', 'PUT', {
        firstName: profile.first_name,
        lastName: profile.last_name,
        name: profile.name,
        email: profile.email,
        jobTitle: profile.job_title,
        departmentId: profile.department_id,
      });
      setDirty(false);
      await refresh();
    }, 'Perfil guardado.');
  }
  const edit = (key: keyof PersonalProfile, value: string | number) => {
    setProfile((p) => p && { ...p, [key]: value });
    setDirty(true);
  };
  if (!profile) return <p role="status">{error || 'Cargando perfil…'}</p>;
  return (
    <div className="profile-layout">
      <div className="account-feedback" aria-live="polite">
        {message && (
          <p className="success-message" role="status">
            {message}
          </p>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>
      <Panel title="Datos personales">
        <div className="profile-photo">
          <Avatar
            name={profile.name}
            photo={
              preview || (w.me.has_photo ? `/api/profile/photo?v=${w.me.photo_version}` : undefined)
            }
          />
          <div>
            <h3>Fotografía de perfil</h3>
            <p>PNG o JPEG · Hasta 2 MB · Recorte cuadrado</p>
            <div className="actions wrap-actions">
              <input
                ref={photoInput}
                type="file"
                accept="image/png,image/jpeg"
                aria-label="Seleccionar fotografía"
                onChange={(e) => {
                  const next = e.target.files?.[0];
                  e.target.value = '';
                  if (!next) return;
                  if (
                    !['image/png', 'image/jpeg'].includes(next.type) ||
                    next.size > 2 * 1024 * 1024
                  ) {
                    setError('Usa una imagen PNG o JPEG de hasta 2 MB.');
                    return;
                  }
                  setError('');
                  setFile(next);
                }}
              />
              <button
                type="button"
                className="button secondary"
                disabled={busy}
                onClick={() => photoInput.current?.click()}
              >
                <Camera size={16} />
                Seleccionar foto
              </button>
              {file && (
                <>
                  <button
                    className="button primary"
                    disabled={busy}
                    onClick={() =>
                      void operation(async () => {
                        await uploadPhoto(file);
                        setFile(undefined);
                        await refresh();
                      }, 'Fotografía guardada.')
                    }
                  >
                    Guardar foto
                  </button>
                  <button className="text-button" onClick={() => setFile(undefined)}>
                    Cancelar selección
                  </button>
                </>
              )}
              {w.me.has_photo && (
                <button
                  className="button secondary"
                  disabled={busy}
                  onClick={() => {
                    if (confirm('¿Eliminar tu fotografía de perfil?'))
                      void operation(async () => {
                        await api('/profile/photo', 'DELETE');
                        setFile(undefined);
                        await refresh();
                      }, 'Fotografía eliminada.');
                  }}
                >
                  <Trash2 size={16} />
                  Eliminar foto
                </button>
              )}
            </div>
          </div>
        </div>
        <form className="account-form" onSubmit={save}>
          <label>
            Nombre
            <input
              autoComplete="given-name"
              required
              maxLength={80}
              value={profile.first_name}
              onChange={(e) => edit('first_name', e.target.value)}
            />
          </label>
          <label>
            Apellidos
            <input
              autoComplete="family-name"
              maxLength={120}
              value={profile.last_name}
              onChange={(e) => edit('last_name', e.target.value)}
            />
          </label>
          <label>
            Nombre visible
            <input
              required
              maxLength={120}
              value={profile.name}
              onChange={(e) => edit('name', e.target.value)}
            />
          </label>
          <label>
            Correo electrónico
            <input
              type="email"
              autoComplete="email"
              maxLength={254}
              value={profile.email}
              onChange={(e) => edit('email', e.target.value)}
            />
            <small>Dato de contacto; el acceso utiliza tu usuario.</small>
          </label>
          <label>
            Cargo profesional
            <input
              maxLength={120}
              value={profile.job_title}
              onChange={(e) => edit('job_title', e.target.value)}
            />
          </label>
          <label>
            Departamento
            <select
              value={profile.department_id}
              onChange={(e) => edit('department_id', Number(e.target.value))}
            >
              {w.departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <div className="form-actions full-width">
            <span>{dirty ? 'Cambios sin guardar' : 'Perfil actualizado'}</span>
            <button className="button primary" disabled={busy || !dirty}>
              {busy ? 'Guardando…' : 'Guardar perfil'}
            </button>
          </div>
        </form>
      </Panel>
      <Panel title="Información de cuenta">
        <dl className="account-info">
          <div>
            <dt>Usuario</dt>
            <dd>{profile.username}</dd>
          </div>
          <div>
            <dt>Rol</dt>
            <dd>{labels[profile.role]}</dd>
          </div>
          {profile.session && (
            <>
              <div>
                <dt>Inicio de esta sesión</dt>
                <dd>
                  {new Date(profile.session.createdAt).toLocaleString('es-ES', {
                    timeZone: 'Europe/Madrid',
                  })}
                </dd>
              </div>
              <div>
                <dt>Caducidad por inactividad</dt>
                <dd>{profile.session.timeoutMinutes} minutos</dd>
              </div>
            </>
          )}
        </dl>
      </Panel>
      <Panel title="Cambiar contraseña">
        <form
          className="account-form password-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (passwords.newPassword !== passwords.confirmation) {
              setError('La confirmación no coincide.');
              return;
            }
            await operation(async () => {
              await api('/profile/password', 'PUT', passwords);
              setPasswords({ currentPassword: '', newPassword: '', confirmation: '' });
              onPasswordChanged();
            }, 'Contraseña actualizada.');
          }}
        >
          <p className="full-width form-hint">
            Usa entre 12 caracteres y 72 bytes. Al guardar se cerrarán tus sesiones y tendrás que
            iniciar sesión con la nueva contraseña.
          </p>
          {(
            [
              ['currentPassword', 'Contraseña actual'],
              ['newPassword', 'Nueva contraseña'],
              ['confirmation', 'Confirmar nueva contraseña'],
            ] as const
          ).map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                required
                type="password"
                autoComplete={key === 'currentPassword' ? 'current-password' : 'new-password'}
                minLength={key === 'currentPassword' ? 1 : 12}
                maxLength={72}
                value={passwords[key]}
                onChange={(e) => setPasswords({ ...passwords, [key]: e.target.value })}
              />
            </label>
          ))}
          <div className="form-actions full-width">
            <button className="button primary" disabled={busy}>
              {busy ? 'Guardando…' : 'Cambiar contraseña'}
            </button>
          </div>
        </form>
      </Panel>
    </div>
  );
}
