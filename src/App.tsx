import { useEffect, useState } from "react";
import { BrowserRouter, Link, NavLink, Route, Routes } from "react-router-dom";
import { getHealth } from "./lib/api";
import "./App.css";
import "./features.css";
import { AuthProvider } from "./components/AuthProvider";
import { Account, Protected } from "./components/Account";
import { AuthPage } from "./pages/AuthPage";
import { RoomsPage } from "./pages/RoomsPage";
import { ReservationsPage } from "./pages/ReservationsPage";

type ServiceState = "loading" | "connected" | "database-error" | "offline";

function Arrow() {
  return <span aria-hidden="true">↗</span>;
}

function ServiceStatus() {
  const [state, setState] = useState<ServiceState>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getHealth(controller.signal)
      .then((health) =>
        setState(health.status === "ok" ? "connected" : "database-error"),
      )
      .catch(() => {
        if (!controller.signal.aborted) setState("offline");
      });
    return () => controller.abort();
  }, [attempt]);

  const content = {
    loading: ["Vérification en cours", "Connexion aux services EasyBooking…"],
    connected: ["Tout est connecté", "Le serveur et MongoDB sont accessibles."],
    "database-error": [
      "MongoDB indisponible",
      "Le serveur répond, mais la base est inaccessible.",
    ],
    offline: [
      "Serveur indisponible",
      "Impossible de joindre le serveur. Vérifiez son démarrage.",
    ],
  }[state];

  return (
    <section
      className={`service-card service-${state}`}
      aria-labelledby="service-heading"
    >
      <div className="service-topline">
        <span className="eyebrow" id="service-heading">
          État des services
        </span>
        <span className="live-label">LOCAL</span>
      </div>
      <div className="service-content" role="status" aria-live="polite">
        <span className="status-light" aria-hidden="true" />
        <div>
          <h3>{content[0]}</h3>
          <p>{content[1]}</p>
        </div>
      </div>
      <button
        className="text-button"
        disabled={state === "loading"}
        onClick={() => {
          setState("loading");
          setAttempt((value) => value + 1);
        }}
      >
        {state === "loading" ? "Vérification…" : "Vérifier à nouveau"}{" "}
        <span aria-hidden="true">↻</span>
      </button>
    </section>
  );
}

function Home() {
  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">VOTRE ESPACE EASYBOOKING</span>
        <span className="version-label">
          Votre espace <span>0.2</span>
        </span>
      </div>
      <section className="hero">
        <div className="hero-copy">
          <span className="pill">
            <span /> Le début d’un séjour, en toute simplicité
          </span>
          <h1>
            Une chambre.
            <br />
            Un séjour.
            <br />
            <em>L’esprit tranquille.</em>
          </h1>
          <p>
            Un espace simple pour trouver votre prochaine chambre et retrouver
            vos réservations. Votre prochaine pause commence ici.
          </p>
          <Link className="primary-button" to="/chambres">
            Découvrir l’espace chambres <Arrow />
          </Link>
          <span className="hero-note">
            Choisissez vos dates et réservez en quelques clics.
          </span>
        </div>
        <div
          className="room-art"
          role="img"
          aria-label="Illustration d’une chambre lumineuse avec un lit, une fenêtre et une plante"
        >
          <div className="art-window" />
          <div className="art-sunlight" />
          <div className="art-picture" />
          <div className="art-lamp" />
          <div className="art-bed">
            <div className="art-headboard" />
            <div className="art-mattress">
              <span />
              <span />
            </div>
            <div className="art-blanket" />
          </div>
          <div className="art-table" />
          <div className="art-plant">
            <i />
            <i />
            <i />
            <span />
          </div>
          <div className="art-caption">
            <span className="caption-icon" aria-hidden="true">
              ☾
            </span>
            <div>
              <strong>Votre prochaine pause</strong>
              <span>Des séjours réservés à la nuit</span>
            </div>
          </div>
        </div>
      </section>
      <div className="section-title">
        <h2>Tout commence ici</h2>
        <span>Votre séjour en toute simplicité</span>
      </div>
      <div className="overview-grid">
        <Link className="feature-card" to="/chambres">
          <div className="card-top">
            <span className="feature-icon" aria-hidden="true">
              ⌂
            </span>
            <span className="soon-label">À découvrir</span>
          </div>
          <h3>Trouver une chambre</h3>
          <p>
            Explorez les chambres et trouvez celle qui correspond à votre
            séjour.
          </p>
          <span className="card-link">
            Espace chambres <Arrow />
          </span>
        </Link>
        <Link className="feature-card" to="/reservations">
          <div className="card-top">
            <span className="feature-icon" aria-hidden="true">
              ▦
            </span>
            <span className="soon-label">À découvrir</span>
          </div>
          <h3>Vos séjours, au même endroit</h3>
          <p>
            Retrouvez vos prochaines réservations et l’historique de vos
            séjours.
          </p>
          <span className="card-link">
            Mes réservations <Arrow />
          </span>
        </Link>
        <ServiceStatus />
      </div>
    </>
  );
}

function Layout() {
  return (
    <>
      <a className="skip-link" href="#main">
        Aller au contenu
      </a>
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" to="/" aria-label="EasyBooking, accueil">
            <span className="brand-mark" aria-hidden="true">
              e<span>.</span>
            </span>
            easybooking<span className="brand-dot">.</span>
          </Link>
          <nav aria-label="Navigation principale">
            <NavLink to="/" end>
              Accueil
            </NavLink>
            <NavLink to="/chambres">Chambres</NavLink>
            <NavLink to="/reservations">Mes réservations</NavLink>
          </nav>
          <Account />
        </div>
      </header>
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/connexion" element={<AuthPage />} />
          <Route path="/inscription" element={<AuthPage register />} />
          <Route
            path="/chambres"
            element={
              <Protected>
                <RoomsPage />
              </Protected>
            }
          />
          <Route
            path="/reservations"
            element={
              <Protected>
                <ReservationsPage />
              </Protected>
            }
          />
          <Route
            path="*"
            element={
              <section className="placeholder-page">
                <h1>Page introuvable</h1>
                <Link className="primary-button" to="/">
                  Retour à l’accueil
                </Link>
              </section>
            }
          />
        </Routes>
      </main>
      <footer>
        <span className="footer-brand">easybooking.</span>
        <span>Le séjour commence par la simplicité.</span>
        <span>EasyBooking · 2026</span>
      </footer>
    </>
  );
}
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Layout />
      </AuthProvider>
    </BrowserRouter>
  );
}
export default App;
