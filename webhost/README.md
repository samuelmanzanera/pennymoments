# PennyMoments — domaine statique (pennymoments.com)

Ce dossier est le site statique à déployer sur **pennymoments.com**. Il ne sert
que deux choses :

1. **La passkey (iOS)** : `/.well-known/apple-app-site-association` (AASA) —
   relie l'app `com.sam-manza.pennymoments` au domaine WebAuthn.
2. **La passkey (Android, plus tard)** : `/.well-known/assetlinks.json`.

## Avant de déployer — 2 valeurs à remplacer

- `TEAM_ID` dans `.well-known/apple-app-site-association`
  → votre Apple Developer **Team ID** (10 caractères). Il n'existe que si vous
  avez rejoint l'Apple Developer Program (99 $/an) :
  https://developer.apple.com/account → Membership details
  (ou Xcode → Settings → Accounts).
  ⚠️ Sans ce programme, les passkeys fonctionnent sur le **simulateur** mais
  pas sur un appareil physique (le droit Associated Domains est réservé aux
  comptes payants). Sur appareil physique sans compte payant : connexion par
  lien magique uniquement.
- `SHA256_HEX_OF_YOUR_ANDROID_SIGNING_CERT` dans `.well-known/assetlinks.json`
  (uniquement si vous ciblez Android ; sinon le fichier peut rester tel quel).

## Déploiement (au choix, gratuit)

### Cloudflare Pages / Netlify
1. Créer un projet "static" pointant sur ce dossier (ou drag & drop sur
   app.netlify.com/drop).
2. Ajouter le domaine custom `pennymoments.com` dans les settings du site et
   suivre les instructions DNS (CNAME ou nameservers).
3. Le fichier `_headers` force le `Content-Type: application/json` sur les
   fichiers `.well-known` (exigé par Apple).

### GitHub Pages
1. Pousser ce dossier dans un repo → Settings → Pages → deploy from branch.
2. Custom domain = `pennymoments.com` (+ CNAME `pennymoments.com` →
   `<user>.github.io`), HTTPS activé.
⚠️ GitHub Pages sert les fichiers sans extension en `application/octet-stream`
— Apple l'accepte en pratique, mais si la validation échoue, préférez
Cloudflare Pages ou Netlify.

### Vercel
`vercel deploy` depuis ce dossier + domaine custom. Le `_headers` Netlify
n'est pas lu par Vercel ; le JSON est servi en `application/json` par défaut
car les fichiers finissent par un contenu JSON valide ? Non — renommez en
`.json` via un `vercel.json` si besoin.

## Vérification après déploiement

```bash
curl -si https://pennymoments.com/.well-known/apple-app-site-association | head -3
# → HTTP/2 200 + Content-Type: application/json
```

Puis côté Supabase : Dashboard → Authentication → Passkeys → RP ID
`pennymoments.com`, origin `https://pennymoments.com`.
