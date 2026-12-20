# Bôrô – plateforme de livraison à la demande (Côte d'Ivoire)

## Le projet
Plateforme 100 % livraison de colis (pas de transport de personnes, pas de restaurants),
inspirée de Lalamove. Lancement à Abidjan. Le plan produit est dans docs/plan.md et le plan
d'implémentation dans docs/plan-implementation.md : les lire avant toute nouvelle fonctionnalité.

## Structure (monorepo pnpm + Turborepo)
- apps/client   : appli Client, Next.js 14 + Capacitor (ci.boro.client)
- apps/livreur  : appli Livreur, Next.js 14 + Capacitor (ci.boro.livreur)
- apps/admin    : back-office, Next.js 14, déployé sur Vercel
- packages/core : types, statuts, rôles, calcul du prix, accès aux données (mock + Supabase)
- packages/ui   : composants Tailwind communs, couleurs, logo
- backend/      : Supabase (migrations SQL, tests pgTAP, Edge Functions)

## Stack
Next.js 14 (App Router), TypeScript strict, Tailwind CSS, TanStack Query, Zustand,
react-hook-form + zod, Supabase, Capacitor, Vercel.
apps/client et apps/livreur : export statique Next.js (output: 'export') pour Capacitor,
donc pas de routes API, pas de Server Actions, pas de middleware, et pas de routes dynamiques [id]
dans ces deux applis (utiliser des paramètres de requête : /course?id=...).

## Règles absolues
1. Une appli n'importe JAMAIS le code d'une autre appli. Ce qui est partagé va dans packages/.
2. Les statuts de course, les rôles et le calcul du prix existent UNE seule fois :
   dans packages/core (et dans backend/ pour le serveur). Ne jamais les recopier.
3. Ne travailler que dans les dossiers indiqués par la tâche. Demander avant d'en toucher d'autres.
4. Toute règle de sécurité et tout calcul d'argent se fait côté serveur (backend/),
   jamais seulement dans l'appli. Activer la sécurité par ligne (RLS) sur chaque table.
5. Ne jamais écrire de clé secrète dans le code : utiliser des variables d'environnement.
6. Après chaque tâche : lancer le lint, les tests et le build, corriger, puis résumer ce qui a changé.

## Statuts d'une course (valeurs exactes)
en_attente, livreur_trouve, arrive_ramassage, colis_recupere, en_route, livre, annule, echec

## Rôles
client, livreur, admin

## Conventions
- Interface en français. Montants en FCFA, entiers, sans décimales. Téléphones au format +225.
- Code (noms de variables, fichiers) en anglais ; textes affichés en français.
- Design mobile d'abord : gros boutons, lisible sur petits téléphones Android et connexion lente.

## Avant de dire « terminé »
- pnpm lint, pnpm test et pnpm build passent sans erreur.
- Dès que backend/ est touché : supabase db reset puis supabase test db passent.
- L'appli concernée se lance avec pnpm dev, et sur l'émulateur Android via Capacitor
  quand la tâche touche au GPS, à l'appareil photo ou aux notifications.
