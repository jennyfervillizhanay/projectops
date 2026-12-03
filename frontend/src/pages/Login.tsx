import { ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { login } from '../lib/api';
export function Login({ onLogin }: { onLogin: () => void }) {
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    setBusy(true);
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
      <div className="login-story">
        <Link className="brand" to="/">
          <img src="/symbol.svg" alt="" />
          <span>
            Project<span>Ops</span>
          </span>
        </Link>
        <div>
          <div className="eyebrow">PROJECT & PORTFOLIO MANAGEMENT</div>
          <h1>
            La claridad que
            <br />
            mueve tus proyectos.
          </h1>
          <p>Una perspectiva compartida del portafolio, las personas y los próximos pasos.</p>
          <div className="login-illustration">
            <div className="illustration-head">
              <span>PORTAFOLIO</span>
              <span>PLANIFICACIÓN / EJECUCIÓN</span>
            </div>
            {[62, 83, 44, 72].map((v, i) => (
              <div className="illustration-row" key={i}>
                <span />
                <i style={{ marginLeft: i * 35, width: v * 3 }} />
                <b />
              </div>
            ))}
            <div className="illustration-marker" />
          </div>
        </div>
        <small>Planificar. Coordinar. Avanzar.</small>
      </div>
      <div className="login-form-area">
        <form onSubmit={submit}>
          <span className="secure-icon">
            <ShieldCheck size={26} />
          </span>
          <h2>Tu oficina de proyectos.</h2>
          <p>Inicia sesión para acceder a tu espacio de trabajo.</p>
          <label>
            Usuario
            <input
              autoComplete="username"
              name="username"
              required
              placeholder="Tu nombre de usuario"
            />
          </label>
          <label>
            Contraseña
            <input
              autoComplete="current-password"
              type="password"
              name="password"
              required
              placeholder="Tu contraseña"
            />
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button disabled={busy} className="button primary">
            {busy ? 'Accediendo…' : 'Entrar en ProjectOps'}
          </button>
          <div className="login-note">
            Entorno de demostración con datos sintéticos.
            <br />
            Acceso mediante las credenciales de la instalación.
          </div>
        </form>
      </div>
    </div>
  );
}
