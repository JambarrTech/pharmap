# PharMap (PWA)

Pharmacies de garde, centres de santé, hôpital et numéros d’urgence à Tivaouane.

## Démarrer

```bash
npm install
cp .env.example .env.local
npm run db:admin:migrate   # applique les migrations Drizzle (Neon/Postgres + PostGIS)
npm run db:admin:seed      # données initiales
npm run dev                # http://localhost:3000
npm run typecheck
npm test
npm run build && npm start # production (le service worker n’est actif qu’ici)
```

## Organisation

```
src/
  app/
    layout.tsx             police Manrope, métadonnées PWA, nonce CSP, onboard-init.js
    globals.css            jetons de design (:root), styles de l’application
    admin-design.css       styles de l’administration (réutilise les jetons :root)
    api/                   bootstrap, places, gardes, annonces, chat, events, itineraire, admin/*
    admin/                 tablette d’administration
  components/
    PharMapApp.tsx         état global, cache local, synchronisation, géolocalisation
    Onboarding.tsx         introduction (fr / wo)
    admin/                 AdminShell, AdminAuth, AdminNav, écrans CRUD et Utilisateurs
  lib/
    bootstrap.ts           agrégation des données publiques (cache tag « bootstrap »)
    ratelimit.ts           clientIp (TRUST_PROXY) + rateLimit (Upstash fail-closed)
    i18n/fr.ts, wo.ts      textes d’introduction
  server/
    db/schema.ts           schéma Drizzle (PostGIS, 16 tables)
    session.ts             sessions opaques, hachage SHA-256 du token, cookie HttpOnly
    password.ts            hachage scrypt, vérification timing-safe
    otp.ts                 code OTP 12 chiffres, HMAC et validation
    email-alerts.ts        alertes admin et OTP via le relais HTTP Alwaysdata (jambarrtech@gmail.com)
    authz.ts               RBAC (super_admin / moderateur / pharmacien)
    request-security.ts    vérification d’origine (CSRF)
    mutation-guard.ts      CSRF + rate limit + revalidateTag("bootstrap")
```

## Configuration

Voir `.env.example`. Variables principales :

- `DATABASE_URL` : Neon/Postgres avec extension PostGIS.
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` : bootstrap du premier `super_admin` (>= 8 caractères). Le mot de passe est haché (scrypt) dans `users.password_hash` ; la comparaison en clair n’est utilisée que pour la migration du compte initial.
- `TRUST_PROXY=1` : à activer **uniquement** derrière un proxy de confiance (Vercel/Cloudflare) pour lire `x-forwarded-for`. Sinon `clientIp` renvoie `"local"`.
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` : rate limiting distribué ; toute erreur Upstash bloque la requête (fail-closed).
- `MAIL_RELAY_URL`, `MAIL_RELAY_SECRET` : relais HTTPS `scripts/alwaysdata-mail-relay.php` hébergé sur Alwaysdata (Vercel ne permet pas le SMTP sortant). Active les alertes mail et la 2FA par code OTP à 12 chiffres vers `ALERT_EMAIL` (par défaut `jambarrtech@gmail.com`). Sans ces variables, la connexion reste à mot de passe seul et les alertes sont ignorées.
- `OTP_SECRET` : clé HMAC des codes OTP (par défaut `ADMIN_PASSWORD` / `DATABASE_URL`).

### Relais mail Alwaysdata

1. Déposer `scripts/alwaysdata-mail-relay.php` sur l’hébergement Alwaysdata.
2. Copier `scripts/mail-relay-config.example.php` vers `mail-relay-config.php` au même endroit (fichier ignoré par git) et renseigner `secret` (long, aléatoire) et `from` (adresse créée dans Emails > Adresses). Depuis les serveurs Alwaysdata, `mail()` envoie sans authentification SMTP.
3. Définir `MAIL_RELAY_URL` (URL HTTPS du script) et `MAIL_RELAY_SECRET` (même `secret`) dans les variables Vercel.

## Sécurité

- Nonce CSP par requête (`src/middleware.ts`), en-têtes HSTS/`no-store` (`next.config.ts`), service worker sans cache des routes API.
- Toutes les mutations passent par `guardMutation` (origine + rate limit) ; les lectures sensibles par `guardRead`.
- RBAC appliqué côté serveur : un `pharmacien` ne peut modifier que son lieu et jamais les champs privilégiés (`kind`, coordonnées, `active`, `status`).
- Toute écriture admin invalide le cache public via `revalidateTag("bootstrap")`.
- Comptes gérés dans `/admin/utilisateurs` (réservé `super_admin`) ; la désactivation révoque les sessions et le dernier `super_admin` ne peut pas être retiré.
- Double authentification : après un mot de passe valide, un code OTP à 12 chiffres (HMAC, 5 min, usage unique, 5 essais max) est envoyé à `jambarrtech@gmail.com` et au compte connecté via `/api/admin/verify-otp` avant création de session.
- Alertes mail vers `jambarrtech@gmail.com` sur tout échec de connexion et toute mutation admin (journal d’audit), avec rédaction des secrets.

## Choix techniques

- **CSS** : `:root` dans `globals.css` est la source unique de jetons ; les couleurs Tailwind (`tw-`, `preflight: false`) et l’admin les référencent. `:focus-visible` est conservé pour l’accessibilité.
- **Carte** : fond stylisé + coordonnées PostGIS / Leaflet pour l’itinéraire.
- **Cache** : `/api/bootstrap` est mis en cache 60 s et revalidé sur mutation ; le client sonde toutes les 5 minutes, au retour du focus (min. 60 s) et au retour en ligne.
- **Langue** : français par défaut, wolof (`wo`) détecté via `navigator.language` ou `localStorage.pharmap:lang`, avec `<html lang>` aligné par `onboard-init.js`.
