# PennyMoments — Landing page (pennymoments.com)

French, conversion-first one-pager for the PennyMoments mobile app, built with
**Vite + React + TypeScript**. It is also the static host for the **passkey
domain binding** files (`.well-known/`), replacing the former `webhost/` folder
— one deployment serves both the marketing site and the WebAuthn config.

```sh
pnpm landing           # dev server (http://localhost:5173)
pnpm landing:build     # typecheck + production build → apps/landing/dist
```

## Avant de publier — valeurs à remplacer

1. **Store URLs** in `src/config.ts`:
   - `appStore` → the real App Store URL (placeholder for now)
   - `googlePlay` → set when Android ships (until then the button shows
     « Bientôt sur Google Play »)
2. **`TEAM_ID`** in `public/.well-known/apple-app-site-association`
   → your Apple Developer **Team ID** (10 caractères) —
   https://developer.apple.com/account → Membership details.
   ⚠️ Sans le programme payant (99 $/an), les passkeys fonctionnent sur le
   **simulateur** mais pas sur un appareil physique (Associated Domains est
   réservé aux comptes payants) ; sur appareil physique, connexion par
   lien magique uniquement.
3. **`SHA256_HEX_OF_YOUR_ANDROID_SIGNING_CERT`** in
   `public/.well-known/assetlinks.json` — uniquement si vous ciblez Android ;
   sinon le fichier peut rester tel quel.

## Passkeys — fichiers `.well-known`

- `/.well-known/apple-app-site-association` (AASA) : relie l'app iOS
  `com.sam-manza.pennymoments` au domaine WebAuthn (webcredentials).
- `/.well-known/assetlinks.json` : équivalent Android (plus tard).
- `public/CNAME` : contient `pennymoments.com`, pour que le domaine custom
  GitHub Pages survit aux déploiements.
- `public/_headers` : force `Content-Type: application/json` sur les fichiers
  `.well-known` — lu par Cloudflare Pages / Netlify, ignoré par GitHub Pages.
- `public/.nojekyll` : empêche GitHub Pages de filtrer les fichiers commençant
  par `.` ou `_`.

⚠️ Sur GitHub Pages, le fichier AASA (sans extension) est servi en
`application/octet-stream` ; Apple l'accepte en pratique. Si la validation
échoue, préférez Cloudflare Pages ou Netlify (où `_headers` s'applique).

Côté Supabase : Dashboard → Authentication → Passkeys →
RP ID `pennymoments.com`, origin `https://pennymoments.com`
(config aussi dans `supabase/config.toml`).

## Déploiement — GitHub Pages

`.github/workflows/deploy-landing.yml` (à la racine du repo) build et déploie
`dist/` sur chaque push vers `main` touchant `apps/landing/**`. Setup
one-time dans le repo :

1. **Settings → Pages → Source : "GitHub Actions"**.
2. **Settings → Pages → Custom domain : `pennymoments.com`**.
3. DNS (chez le registrar) :
   - Apex : `A` `@` → `185.199.108.153`, `185.199.109.153`,
     `185.199.110.153`, `185.199.111.153`
   - `www` : `CNAME` → `samuelmanzanera.github.io`
4. Une fois vérifié : **Enforce HTTPS**.

### Vérification après déploiement

```bash
curl -si https://pennymoments.com/.well-known/apple-app-site-association | head -3
curl -si https://pennymoments.com/.well-known/assetlinks.json | head -3
curl -si https://pennymoments.com | head -3   # la landing page
```
