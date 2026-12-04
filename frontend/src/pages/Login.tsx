import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { login } from '../lib/api';
export function Login({ onLogin }: { onLogin: () => void }) {
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [visible, setVisible] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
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
    <div className="login-page">
      <div className="login-brand">
        <img src="/symbol.svg" alt="" />
        <span>
          ProjectOps<small>Gestión de proyectos y portafolios</small>
        </span>
      </div>
      <section className="login-card">
        <div className="login-mark">
          <img src="/symbol.svg" alt="Símbolo de cuatro piezas ProjectOps" />
        </div>
        <h1>Accede a tu espacio</h1>
        <p>Oficina de gestión de proyectos</p>
        <form onSubmit={submit}>
          <label>
            Usuario
            <input
              autoComplete="username"
              name="username"
              required
              placeholder="Tu usuario"
              autoFocus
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
              />
              <button
                type="button"
                className="icon-button"
                aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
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
            {busy ? 'Accediendo…' : 'Entrar en ProjectOps'}
          </button>
        </form>
        <div className="login-note">
          <ShieldCheck size={15} />
          <span>
            Demostración · Datos sintéticos
            <br />
            Credenciales de tu instalación local.
          </span>
        </div>
      </section>
      <footer>ProjectOps · Sesión protegida</footer>
    </div>
  );
}
