"use client";

import { useState, type FormEvent } from "react";
import { Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck } from "lucide-react";
import { useAdminAuth } from "./AdminAuth";
import BrandMark from "./BrandMark";

function friendlyError(message: string) {
  const m = message.toLowerCase();
  if (m.includes("incorrect")) return "Identifiant ou mot de passe incorrect. Vérifiez votre saisie puis réessayez.";
  if (m.includes("non configur")) return "La connexion administrateur n’est pas encore configurée. Contactez le responsable technique.";
  if (m.includes("trop de tentatives") || m.includes("too many") || m.includes("rate")) return "Trop de tentatives. Veuillez patienter quelques instants avant de réessayer.";
  if (m.includes("service") || m.includes("indisponible")) return "Le service est momentanément indisponible. Réessayez dans un instant.";
  if (m.includes("code") || m.includes("expir")) return "Code de confirmation invalide ou expiré. Veuillez réessayer.";
  return message || "Une erreur est survenue. Veuillez réessayer.";
}

export default function AdminLogin() {
  const { login, verifyOtp } = useAdminAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [challenge, setChallenge] = useState<{ id: string; alertEmail: string } | null>(null);
  const [otp, setOtp] = useState("");

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!email.trim() || !password) {
      setError("Veuillez saisir votre identifiant et votre mot de passe administrateur.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const result = await login(email, password);
      setPassword("");
      if (result.mfa) {
        setChallenge({ id: result.challengeId, alertEmail: result.alertEmail });
        setOtp("");
      } else {
        setEmail("");
      }
    } catch (err) {
      setError(friendlyError(err instanceof Error ? err.message : "Erreur de connexion."));
    } finally {
      setLoading(false);
    }
  };

  const onVerify = async (e: FormEvent) => {
    e.preventDefault();
    if (loading || !challenge) return;
    if (!/^\d{12}$/.test(otp)) {
      setError("Saisissez le code de confirmation à 12 chiffres.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await verifyOtp(challenge.id, otp);
      setChallenge(null);
      setOtp("");
      setEmail("");
    } catch (err) {
      setError(friendlyError(err instanceof Error ? err.message : "Code invalide."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login">
      <div className="admin-login-bg" aria-hidden="true">
        <span className="admin-login-orb admin-login-orb-a" />
        <span className="admin-login-orb admin-login-orb-b" />
        <span className="admin-login-grid" />
      </div>

      <div className="admin-login-shell">
        <section className="admin-login-hero" aria-label="Présentation PHARMAP">
          <div className="admin-login-brand">
            <BrandMark />
            <div>
              <div className="admin-login-brand-name">PHARMAP</div>
              <div className="admin-login-brand-tag">Santé • Gestion • Confiance</div>
            </div>
          </div>

          <p className="admin-login-kicker">Espace d’administration</p>
          <h1 className="admin-login-title">
            Bienvenue dans votre
            <span> espace d&apos;administration</span>
          </h1>
          <p className="admin-login-lead">
            Gérez efficacement les gardes pharmaceutiques, les établissements de santé et les annonces depuis un espace centralisé.
          </p>

          <div className="admin-login-features">
            <div className="admin-login-feature">
              <span className="admin-login-feature-dot" aria-hidden="true" />
              <span>Gardes planifiées et publiées en toute clarté</span>
            </div>
            <div className="admin-login-feature">
              <span className="admin-login-feature-dot" aria-hidden="true" />
              <span>Établissements et informations de santé à jour</span>
            </div>
            <div className="admin-login-feature">
              <span className="admin-login-feature-dot" aria-hidden="true" />
              <span>Annonces officielles diffusées en confiance</span>
            </div>
          </div>

          <div className="admin-login-illustration" aria-hidden="true">
            <svg viewBox="0 0 420 320" className="admin-login-illus-svg" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#D1FAE5" stopOpacity=".9" />
                  <stop offset="100%" stopColor="#A7F3D0" stopOpacity=".25" />
                </linearGradient>
                <linearGradient id="lg2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10A56F" />
                  <stop offset="100%" stopColor="#064E3B" />
                </linearGradient>
              </defs>
              <circle cx="320" cy="90" r="110" fill="url(#lg1)" />
              <circle cx="95" cy="245" r="70" fill="#D1FAE5" fillOpacity=".45" />
              <rect x="132" y="72" width="156" height="196" rx="24" fill="#FFFFFF" fillOpacity=".72" stroke="#D1FAE5" />
              <rect x="152" y="96" width="116" height="10" rx="5" fill="#D1FAE5" />
              <rect x="152" y="118" width="76" height="10" rx="5" fill="#ECFDF5" />
              <rect x="152" y="150" width="116" height="38" rx="12" fill="#F0FDF9" stroke="#D1FAE5" />
              <rect x="152" y="198" width="116" height="38" rx="12" fill="#F0FDF9" stroke="#D1FAE5" />
              <circle cx="172" cy="169" r="10" fill="#D1FAE5" />
              <path d="M172 164v10M167 169h10" stroke="#087F5B" strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="172" cy="217" r="10" fill="#D1FAE5" />
              <path d="M168 217h8" stroke="#087F5B" strokeWidth="1.8" strokeLinecap="round" />
              <g transform="translate(272 170)">
                <path d="M34 0v68M0 34h68" stroke="url(#lg2)" strokeWidth="14" strokeLinecap="round" />
                <path d="M34 0v68M0 34h68" stroke="#ECFDF5" strokeWidth="3" strokeLinecap="round" strokeOpacity=".35" />
              </g>
              <g transform="translate(58 92)" fill="none" stroke="#087F5B" strokeOpacity=".35">
                <circle cx="22" cy="22" r="20" />
                <path d="M22 10v24M10 22h24" strokeLinecap="round" />
              </g>
              <path d="M332 250c18-18 46-18 64 0-18 18-46 18-64 0Z" fill="#A7F3D0" fillOpacity=".55" />
              <path d="M346 242c10-20 34-30 56-24-6 24-28 40-52 38" fill="#6BCB9A" fillOpacity=".35" />
            </svg>
          </div>
        </section>

        <section className="admin-login-panel" aria-label="Formulaire de connexion">
          <div className="admin-login-card">
            <div className="admin-login-card-top">
              <div className="admin-login-card-badge">
                <ShieldCheck size={16} aria-hidden="true" />
                <span>Accès sécurisé</span>
              </div>
              <div className="admin-login-mobile-brand">
                <BrandMark size={40} />
                <div>
                  <div className="admin-login-brand-name">PHARMAP</div>
                  <div className="admin-login-brand-tag">Santé • Gestion • Confiance</div>
                </div>
              </div>
              <h2 className="admin-login-card-title">{challenge ? "Vérification en deux étapes" : "Connexion administrateur"}</h2>
              <p className="admin-login-card-sub">
                {challenge ? `Saisissez le code à 12 chiffres envoyé à ${challenge.alertEmail}.` : "Accédez à votre espace de gestion PHARMAP."}
              </p>
            </div>

            {challenge ? (
            <form className="admin-login-form" onSubmit={onVerify} noValidate>
              <label className="admin-login-label" htmlFor="admin-otp">Code de confirmation (12 chiffres)</label>
              <div className={"admin-login-input-wrap" + (error ? " has-error" : "")}>
                <span className="admin-login-input-icon" aria-hidden="true">
                  <KeyRound size={18} />
                </span>
                <input
                  id="admin-otp"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{12}"
                  maxLength={12}
                  className="admin-login-input"
                  value={otp}
                  onChange={(e) => { setOtp(e.target.value.replace(/\D/g, "").slice(0, 12)); if (error) setError(""); }}
                  placeholder="000000000000"
                  autoComplete="one-time-code"
                  autoFocus
                  disabled={loading}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "admin-login-error" : "admin-login-security"}
                />
              </div>

              {error && (
                <p className="admin-login-error" id="admin-login-error" role="alert" aria-live="polite">
                  {error}
                </p>
              )}

              <button type="submit" className="admin-login-submit" disabled={loading}>
                {loading ? (
                  <>
                    <span className="admin-login-spinner" aria-hidden="true" />
                    Vérification…
                  </>
                ) : (
                  "Valider le code"
                )}
              </button>
              <button
                type="button"
                className="admin-login-back"
                onClick={() => { setChallenge(null); setOtp(""); setError(""); }}
                disabled={loading}
              >
                Retour à la connexion
              </button>
            </form>
            ) : (
            <form className="admin-login-form" onSubmit={onSubmit} noValidate>
              <label className="admin-login-label" htmlFor="admin-email">Identifiant (email)</label>
              <div className={"admin-login-input-wrap" + (error ? " has-error" : "")}>
                <span className="admin-login-input-icon" aria-hidden="true">
                  <Mail size={18} />
                </span>
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  className="admin-login-input"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); if (error) setError(""); }}
                  placeholder="admin@pharmap.sn"
                  autoComplete="username"
                  autoFocus
                  disabled={loading}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "admin-login-error" : "admin-login-security"}
                />
              </div>

              <label className="admin-login-label" htmlFor="admin-password">Mot de passe administrateur</label>
              <div className={"admin-login-input-wrap" + (error ? " has-error" : "")}>
                <span className="admin-login-input-icon" aria-hidden="true">
                  <Lock size={18} />
                </span>
                <input
                  id="admin-password"
                  name="password"
                  type={show ? "text" : "password"}
                  className="admin-login-input"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); if (error) setError(""); }}
                  placeholder="Saisissez votre mot de passe"
                  autoComplete="current-password"
                  autoFocus
                  disabled={loading}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "admin-login-error" : "admin-login-security"}
                />
                <button
                  type="button"
                  className="admin-login-toggle"
                  onClick={() => setShow((v) => !v)}
                  aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                  aria-pressed={show}
                  disabled={loading}
                >
                  {show ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>

              {error && (
                <p className="admin-login-error" id="admin-login-error" role="alert" aria-live="polite">
                  {error}
                </p>
              )}

              <button type="submit" className="admin-login-submit" disabled={loading}>
                {loading ? (
                  <>
                    <span className="admin-login-spinner" aria-hidden="true" />
                    Connexion en cours…
                  </>
                ) : (
                  "Se connecter"
                )}
              </button>
            </form>
            )}

            <p className="admin-login-security" id="admin-login-security">
              <ShieldCheck size={15} aria-hidden="true" />
              <span>Accès réservé aux administrateurs autorisés.</span>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
