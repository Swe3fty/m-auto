# M&Auto

Site d'une micro-entreprise du Finistère (atelier à Plouguin) : vente de véhicules d'occasion et services auto
(nettoyage, mécanique, installation CarPlay, ciel étoilé).

## Fonctionnalités

**Site public**
- Accueil : accroche, accès aux véhicules et aux prestations, comparateur avant / après, zone d'intervention sur carte (OpenStreetMap).
- Catalogue des véhicules et fiche détaillée de chaque véhicule (galerie photos, caractéristiques, lien Leboncoin).
- Prestations avec leurs tarifs, et demande de réservation (atelier ou à domicile, avec frais de déplacement au km).
- Pages légales : mentions légales, politique de confidentialité, CGV.
- Aucun cookie tiers ni traceur.

**Espace administrateur** (`/connexion`)
- Ajout et modification des véhicules, envoi des photos (redimensionnées dans le navigateur, en WebP).
- Suivi des demandes de réservation.
- Modification des tarifs, avec aperçu.
- Devis et factures imprimables.

## Technique

- [Astro](https://astro.build) en rendu serveur sur **Cloudflare Workers** (`@astrojs/cloudflare`) ; les pages statiques sont prérendues.
- **D1** (binding `DB`) : véhicules, demandes, tarifs, documents, tentatives de connexion.
- **Workers KV** (binding `PHOTOS`) : photos des véhicules.
- Authentification de l'admin par cookie de session signé (HMAC), mot de passe haché.
- Pas de framework UI : CSS dans `src/styles/global.css` et dans chaque composant.

## Démarrage en local

```sh
npm install
npm run db:local        # applique les migrations D1 en local
npm run db:seed         # données de démonstration
node scripts/hash-mdp.mjs   # génère ADMIN_PASSWORD_HASH et SESSION_SECRET
```

Créer un fichier `.dev.vars` (jamais commité) :

```
ADMIN_EMAIL=...
ADMIN_PASSWORD_HASH=...
SESSION_SECRET=...
```

Puis :

```sh
npm run dev             # http://localhost:4321
npm run build           # vérifie que le site compile
```

## Mise en ligne

Chaque push sur `main` déclenche le déploiement automatique (Cloudflare Workers Builds).

À faire à la main quand c'est nécessaire :

```sh
npx wrangler d1 migrations apply m-auto --remote   # après l'ajout d'une migration
npx wrangler secret put ADMIN_EMAIL                # idem ADMIN_PASSWORD_HASH, SESSION_SECRET
```

## Organisation du code

| Chemin | Contenu |
|---|---|
| `src/site.ts` | Coordonnées, prestations, zone de déplacement (certaines valeurs sont encore fictives et marquées comme telles) |
| `src/pages/` | Pages publiques, `admin/` et `api/` (dont `api/admin/`) |
| `src/lib/` | Accès à D1 (`vehicules.ts`, `tarifs.ts`, `documents.ts`), `auth.ts`, `slug.ts` |
| `src/middleware.ts` | Protège `/admin` et `/api/admin` |
| `migrations/` | Schéma D1 |
| `seed.sql` | Données de démonstration (local uniquement) |
| `public/` | Images statiques (accueil, prestations, traces de pneu en fond) |

## Images

Les photos de l'accueil et des prestations sont des photos d'illustration libres (Wikimedia Commons) en attendant les vraies
photos de M&Auto ; leurs auteurs et licences sont cités dans les mentions légales.

Le fond « traces de pneu » de l'accueil est dessiné dans `public/traces-pneu.svg`, puis converti en WebP (plus léger à afficher) :

```sh
node -e "require('sharp')('public/traces-pneu.svg',{density:86.4}).webp({lossless:true}).toFile('public/traces-pneu.webp')"
```
