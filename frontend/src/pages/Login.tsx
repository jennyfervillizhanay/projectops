import { Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { login } from '../lib/api';
import { Modal } from '../components/ui';
export function Login({ onLogin }: { onLogin: () => void }) {
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [visible, setVisible] = useState(false),
    [recovery, setRecovery] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    const d = new FormData(e.currentTarget);
    try {
      await login(String(d.get('username')), String(d.get('password')));
      onLogin();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-page">
      <section className="login-content" aria-labelledby="login-title">
        <div className="login-identity">
          <img src="/symbol.svg" alt="Isotipo ProjectOps" />
          <span>ProjectOps</span>
        </div>
        <h1 id="login-title">Iniciar sesión en ProjectOps</h1>
        <form onSubmit={submit} aria-busy={busy}>
          <label>
            Usuario
            <input
              autoComplete="username"
              name="username"
              required
              placeholder="Tu usuario"
              autoFocus
              disabled={busy}
            />
          </label>
          <label>
            Contraseña
            <div className="password-field">
              <input
                aria-label="Contraseña"
                autoComplete="current-password"
                type={visible ? 'text' : 'password'}
                name="password"
                required
                placeholder="Tu contraseña"
                disabled={busy}
              />
              <button
                type="button"
                className="icon-button"
                aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                aria-pressed={visible}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button className="button primary" disabled={busy}>
            {busy ? 'Iniciando sesión…' : 'Iniciar sesión'}
          </button>
        </form>
        <button className="text-button recovery-link" onClick={() => setRecovery(true)}>
          ¿Has olvidado la contraseña?
        </button>
      </section>
      <footer>ProjectOps · Sesión protegida</footer>
      {recovery && (
        <Modal title="Recuperar acceso" onClose={() => setRecovery(false)}>
          <div className="detail-content">
            <p>
              Contacta con la persona que administra esta instalación para restablecer tu
              contraseña.
            </p>
            <p>Si administras el entorno local, ejecuta desde la carpeta del proyecto:</p>
            <code>python3 scripts/local.py reset-password</code>
            <p>
              La herramienta solicita el usuario y la nueva contraseña de forma oculta. No hay un
              servicio de recuperación por correo configurado.
            </p>
          </div>
        </Modal>
      )}
    </main>
  );
}
