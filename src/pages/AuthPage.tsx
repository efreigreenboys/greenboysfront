import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import type { User } from "../lib/api";
import { useAuth } from "../lib/auth-context";
export function AuthPage({ register = false }: { register?: boolean }) {
  const { user, accept, loading } = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const destination =
    typeof location.state?.from === "string" &&
    location.state.from.startsWith("/") &&
    !location.state.from.startsWith("//")
      ? location.state.from
      : "/chambres";
  if (loading)
    return (
      <p className="loading-state" role="status">
        Chargement de votre session…
      </p>
    );
  if (user) return <Navigate to={destination} replace />;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const body = {
      email: String(data.get("email")).trim(),
      password: String(data.get("password")),
      ...(register ? { username: String(data.get("username")).trim() } : {}),
    };
    try {
      const value = await api<User>(
        register ? "/auth/register" : "/auth/login",
        { method: "POST", body: JSON.stringify(body) },
      );
      accept(value);
      navigate(destination, {
        replace: true,
        state: {
          notice: register
            ? "Votre compte a été créé. Bienvenue sur EasyBooking !"
            : "Vous êtes connecté.",
        },
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="auth-layout">
      <div className="auth-intro">
        <span className="eyebrow">VOTRE PROCHAIN SÉJOUR COMMENCE ICI</span>
        <h1>
          {register
            ? `Un compte.
Toutes vos envies.`
            : `Heureux de
vous retrouver.`}
        </h1>
        <p>
          Une chambre qui vous ressemble, des dates qui vous conviennent.
          Retrouvez tous vos séjours au même endroit.
        </p>
        <div className="auth-illustration" aria-hidden="true">
          ⌂<span>Faites comme chez vous.</span>
        </div>
      </div>
      <div className="auth-panel">
        <span className="pill">EasyBooking</span>
        <h2>{register ? "Créer mon compte" : "Me connecter"}</h2>
        <p>
          {register
            ? "Quelques informations, et c’est parti."
            : "Accédez à votre espace personnel."}
        </p>
        <form onSubmit={submit} key={register ? "register" : "login"}>
          {register && (
            <label>
              Nom d’utilisateur
              <input
                name="username"
                autoComplete="nickname"
                minLength={2}
                maxLength={60}
                required
                placeholder="Votre nom"
              />
            </label>
          )}
          <label>
            Adresse e-mail
            <input
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              required
              placeholder="vous@exemple.fr"
            />
          </label>
          <label>
            Mot de passe
            <input
              name="password"
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              minLength={register ? 12 : 1}
              maxLength={128}
              required
              aria-describedby={register ? "password-help" : undefined}
            />
          </label>
          {register && (
            <p className="field-help" id="password-help">
              12 caractères minimum, avec une majuscule, une minuscule, un
              chiffre et un symbole.
            </p>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="primary-button wide" disabled={busy} type="submit">
            {busy
              ? "Un instant…"
              : register
                ? "Créer mon compte"
                : "Me connecter"}{" "}
            <span aria-hidden="true">↗</span>
          </button>
        </form>
        <p className="auth-switch">
          {register ? "Déjà un compte ?" : "Pas encore de compte ?"}{" "}
          <Link
            to={register ? "/connexion" : "/inscription"}
            state={location.state}
          >
            {register ? "Se connecter" : "Créer un compte"}
          </Link>
        </p>
      </div>
    </section>
  );
}
