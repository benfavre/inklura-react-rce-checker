# Inklura React2Shell Scanner

Une mini-app Next.js (App Router) qui réalise un scan actif et sécurisé pour détecter la vulnérabilité React2Shell (CVE-2025-55182) sur une URL cible, avec retour de métadonnées (code HTTP, headers clés, durée).

## Fonctionnement

- Envoie un payload RSC malformé (multipart/mixed) vers des endpoints Flight/RSC courants (`/_next/flight?__flight__=1`, `/?__flight__=1`, `/_next/data/index.rsc`).
- N'exécute pas de code arbitraire : le payload déclenche uniquement les chemins d'erreur/digest RSC attendus.
- Heuristiques de détection :
  - `500` + corps commençant par `E{"digest"` → vulnérable (confiance haute).
  - `500` + traces RSC/React → vulnérable (confiance moyenne).
  - `text/x-component` sans erreur → exposition RSC (confiance basse).
- Rate limit simple en mémoire (10 req / minute / IP) côté API.

## Démarrage local

Pré-requis : Bun.

```bash
bun install
bun dev
```

L'UI (FR-first, EN fallback) est accessible sur `http://localhost:3000`.

## API

- `POST /api/scan`  
  Body: `{ "url": "https://example.com" }`  
  Réponse: `{ target, vulnerable, confidence, reason, evidence }`.

## Tests

```bash
bun test
```

## Déploiement Vercel

Le projet est prêt App Router / Node runtime. Aucune variable d'env requise. Déployez directement (Vercel détecte Bun).

## Remédiation recommandée

- Mettre à jour React/Next vers une version corrigée.
- Rebuild + purge CDN.
- Révoquer secrets/session si du code non fiable a pu être exécuté.
