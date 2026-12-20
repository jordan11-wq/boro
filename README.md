# Bôrô – livraison à la demande (Abidjan)

Monorepo pnpm + Turborepo : trois applis Next.js 14 (deux emballées avec Capacitor) et un serveur Supabase.
Le plan produit est dans [docs/plan.md](docs/plan.md), le plan d'implémentation dans [docs/plan-implementation.md](docs/plan-implementation.md), et les règles de code dans [CLAUDE.md](CLAUDE.md).

| Dossier | Contenu |
|---|---|
| `apps/client` | Appli Client (`ci.boro.client`), export statique + Capacitor |
| `apps/livreur` | Appli Livreur (`ci.boro.livreur`), export statique + Capacitor |
| `apps/admin` | Back-office web (Vercel) |
| `apps/site` | Landing page clients & « Devenir livreur » (export statique Vercel) |
| `packages/core` | Types, statuts, rôles, calcul du prix, accès aux données |
| `packages/ui` | Composants Tailwind communs |
| `backend/supabase` | Migrations SQL, tests pgTAP, Edge Functions |

## Prérequis
- Node.js 22 LTS et pnpm (`corepack enable`)
- Docker Desktop et Supabase CLI (`brew install supabase/tap/supabase`)
- Android Studio avec un émulateur Android

## Installer
```bash
cp .env.example .env      # puis remplir les clés
pnpm install
```

## Lancer
```bash
pnpm lint && pnpm test && pnpm build

pnpm --filter client dev     # appli Client dans le navigateur
pnpm --filter livreur dev    # appli Livreur dans le navigateur
pnpm --filter admin dev      # back-office

# Sur l'émulateur Android (client ou livreur)
pnpm --filter client build && pnpm --filter client exec cap sync android && pnpm --filter client exec cap run android

cd backend && supabase start   # base locale, Studio sur http://127.0.0.1:54323
supabase db reset && supabase test db
```
