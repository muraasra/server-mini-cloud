# Backend Node/Express pour "my-personal-cloud"

Ce dossier contient un petit backend **Node/Express** qui stocke toutes les données dans un fichier JSON sur le disque.

## Démarrage en local

```bash
cd server
npm install
npm run dev
```

Le serveur écoute par défaut sur le port **4000**.

## Stockage

- Par défaut, la base est stockée dans `server/data/db.json`.
- Vous pouvez changer l'emplacement avec la variable d'environnement:

```bash
DATA_PATH=/data/db.json
```

## Endpoints principaux

- `GET /health` — vérification simple.
- `GET /api/:store` — liste tous les éléments d'un store (`users`, `folders`, `files`, `records`, `customFields`, `logs`, `settings`, `fileBlobs`).
- `GET /api/:store/:id` — récupère un élément par id.
- `POST /api/:store` — crée un élément (si `id` est absent, il est généré).
- `PUT /api/:store/:id` — met à jour un élément existant.
- `DELETE /api/:store/:id` — supprime un élément.
- `POST /api/import` — remplace toute la base par un JSON (compatible avec la structure d'export actuelle côté frontend).

## Déploiement gratuit (avec stockage persistant)

### Option 1 — Fly.io (recommandé)

1. Installer `flyctl` (voir la doc Fly.io).
2. Depuis `server/`:

```bash
flyctl launch
```

3. Créer un volume persistant:

```bash
flyctl volumes create data --size 1
```

4. Dans `fly.toml`, monter le volume:

```toml
[mounts]
  source = "data"
  destination = "/data"
```

5. Définir la variable d'environnement pour que la base soit stockée sur le volume:

```bash
flyctl secrets set DATA_PATH=/data/db.json
```

6. Déployer:

```bash
flyctl deploy
```

### Option 2 — Railway

1. Créer un nouveau projet Railway et importer ce dossier `server/`.
2. Ajouter un volume persistant monté sur `/data`.
3. Définir la variable d'environnement:

```bash
DATA_PATH=/data/db.json
```

4. Lancer le déploiement. Le backend aura un stockage persistant dans `/data/db.json`.

