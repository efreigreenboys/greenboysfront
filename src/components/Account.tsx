import { useState } from "react";
import type { ReactNode } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth-context";
export function Protected({ children }: { children: ReactNode }) {
  const { user, loading, error, refresh } = useAuth();
  const location = useLocation();
  if (loading)
    return (
      <p className="loading-state" role="status">
        Chargement de votre session…
      </p>
    );
  if (error && !user)
    return (
      <section className="empty-state">
        <h1>Connexion nécessaire</h1>
        <p role="alert">{error}</p>
        <button className="secondary-button" onClick={refresh}>
          Réessayer
        </button>
        <Link className="primary-button" to="/connexion">
          Se connecter
        </Link>
      </section>
    );
  if (!user)
    return (
      <Navigate to="/connexion" state={{ from: location.pathname }} replace />
    );
  return children;
}
export function Account() {
  const { user, loading, logout } = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  if (loading) return <span className="account-loading">Connexion…</span>;
  if (!user)
    return (
      <div className="account-links">
        <Link to="/connexion">Connexion</Link>
        <Link className="register-link" to="/inscription">
          Créer un compte <span aria-hidden="true">↗</span>
        </Link>
      </div>
    );
  return (
    <div className="account">
      <details>
        <summary>
          <span className="avatar">
            {user.username.slice(0, 1).toUpperCase()}
          </span>
          <span>{user.username}</span>
          <span aria-hidden="true">⌄</span>
        </summary>
        <div className="account-dropdown">
          <p>{user.email}</p>
          <button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                await logout();
                navigate("/connexion", { replace: true });
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Déconnexion…" : "Se déconnecter"}
          </button>
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
        </div>
      </details>
    </div>
  );
}
