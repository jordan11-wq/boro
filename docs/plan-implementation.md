# Plan d'implémentation – Bôrô (Next.js + Capacitor + Supabase)

*Version du 11 déc. 2026. Remplace l'ancien plan Flutter. Stack : Next.js 14, Capacitor, pnpm + Turborepo, Supabase. Produit selon le prompt 04 ; à donner au prompt 05 (Gemini / Antigravity).*


## 1. Principes non négociables
- **Trois applis séparées** : `apps/client`, `apps/livreur`, `apps/admin`. Aucune n'importe une autre ; le partagé va dans `packages/`. Vérifié par une règle ESLint `no-restricted-imports` (chaque appli interdit `@boro/client`, `@boro/livreur`, `@boro/admin` et les chemins `../../apps/*`) qui fait échouer `pnpm lint`.
- **Le serveur décide** : prix, statuts, dispatch, argent, droits. Les applis affichent et demandent ; elles n'envoient jamais un prix, un solde ni un statut arbitraire. RLS sur chaque table ; colonnes sensibles modifiables uniquement par fonctions SQL `security definer` ou Edge Functions.
- **Une seule définition** des statuts, rôles, véhicules et du calcul du prix : `packages/core` (TypeScript) et `backend/` (SQL). La parité est vérifiée par des tests (voir §6).
- Français à l'écran, anglais dans le code. Montants en FCFA entiers (`bigint` en base, `number` entier en TS). Téléphones normalisés `+225XXXXXXXXXX` (10 chiffres après l'indicatif).
- Petits Android, réseau lent : bundle léger, carte chargée à la demande, gros boutons (hauteur ≥ 56 px), texte ≥ 16 px, états de chargement et hors ligne partout.

## 2. Stack
| Partie | Choix |
|---|---|
| Monorepo | pnpm workspaces + Turborepo, Node 22 LTS, TypeScript strict |
| Client, Livreur | Next.js 14 App Router, `output: 'export'`, Tailwind, Capacitor 6 (Android ; iPhone pour le client en V2) |
| Admin | Next.js 14 App Router (rendu serveur) sur Vercel, `@supabase/ssr` + middleware |
| État | TanStack Query (données serveur, cache, retry) + Zustand (état local : brouillon de commande, statut En ligne) |
| Formulaires | react-hook-form + zod (schémas partagés dans core) |
| Serveur | Supabase : Postgres 15 + PostGIS, Auth téléphone, Realtime, Storage, Edge Functions (Deno), pg_cron, pg_net |
| Cartes | Google Maps JavaScript API (`@vis.gl/react-google-maps`) dans les applis ; Google Routes API **côté serveur uniquement** |
| Push / sonnerie | Firebase Cloud Messaging (`@capacitor-firebase/messaging`) + canal Android haute priorité avec son personnalisé + petit plugin natif « full-screen intent » |
| GPS arrière-plan | `@capacitor-community/background-geolocation` (service au premier plan avec notification persistante) |
| Caméra | `@capacitor/camera` (selfie : `source: Camera`, galerie interdite) |
| SMS / OTP | Supabase Auth + « Send SMS Hook » vers un fournisseur (Twilio au début, fournisseur local ensuite) |
| Paiement | CinetPay (Wave, Orange Money, MTN MoMo, Moov Money), tranche 5 |
| Tests | Vitest (core, ui, applis), Playwright (admin + client web), pgTAP (`supabase test db`), `deno test` (Edge Functions) |
| Déploiement | Vercel : admin, version web du client, landing ; Play Store : Bôrô et Bôrô Livreur |

## 3. Structure des dossiers
```
boro/
├── CLAUDE.md, AGENTS.md, README.md, .env.example, .gitignore
├── package.json                ← scripts racine : dev, lint, test, build, typecheck, db:*
├── pnpm-workspace.yaml         ← apps/*, packages/*
├── turbo.json                  ← pipelines lint / test / build / typecheck
├── tsconfig.base.json, eslint.config.mjs, .prettierrc
├── docs/  plan.md, plan-implementation.md, screenshots/ (captures d'inspiration)
├── backend/supabase/
│   ├── config.toml
│   ├── migrations/             ← 0001_extensions … (un fichier par sujet, voir §4)
│   ├── seed.sql                ← grille de prix, réglages, comptes de démo (local seulement)
│   ├── tests/                  ← pgTAP : rls_*.sql, state_machine.sql, accept_offer.sql, ledger.sql, pricing_cases.sql (généré)
│   └── functions/
│       ├── _shared/            ← cors, auth (getUser + rôle), supabaseAdmin, fcm, sms, routes, cinetpay, errors
│       ├── quote/  create-order/  offer-respond/  order-action/  verify-delivery/
│       ├── upload-url/  notify/  payments-init/  payments-webhook/  payout-request/
│       └── admin-action/       ← validation livreur, attribution manuelle, remboursement (rôle admin vérifié)
├── packages/
│   ├── core/  (@boro/core)
│   │   ├── src/domain/         ← status.ts (ORDER_STATUSES + transitions), roles.ts, vehicles.ts, pricing.ts,
│   │   │                         money.ts (formatFcfa), phone.ts (normalisation +225), cancellation.ts
│   │   ├── src/schemas/        ← zod : adresse/arrêt, commande, inscription livreur, profil
│   │   ├── src/types/database.ts ← généré par `supabase gen types typescript`
│   │   ├── src/data/           ← interfaces (AuthApi, OrdersApi, DriversApi, WalletApi, AdminApi)
│   │   │   ├── mock/           ← implémentation en mémoire + fausses données (phase 2)
│   │   │   └── supabase/       ← implémentation réelle (phase 3+)
│   │   ├── src/realtime/       ← abonnements commande, position livreur, offres
│   │   └── test/fixtures/pricing_cases.json
│   └── ui/    (@boro/ui)
│       ├── tailwind-preset.ts  ← couleurs, tailles, police
│       └── src/                ← BigButton, Button, Card, PriceTag, StatusBadge, StatusTimeline, PhoneInput,
│                                 OtpInput, Countdown, StarRating, MapView, MapPinPicker, BottomSheet,
│                                 OfflineBanner, EmptyState, Spinner, PhotoCapture (UI seule), AppShell, Logo
└── apps/
    ├── client/   (ci.boro.client)  next.config.mjs (output export, images unoptimized), capacitor.config.ts, android/
    ├── livreur/  (ci.boro.livreur) idem + plugin natif full-screen intent dans android/
    ├── admin/    Next.js serveur, middleware.ts
    └── site/     landing page (phase 6) – Next.js statique sur Vercel
```
Notes :
- `apps/site` est un **ajout** à la structure du PDF : une landing ne doit ni alourdir l'appli Client ni vivre dans le back-office. À valider avant la phase 6.
- **Export statique = pas de routes dynamiques `[id]`** dans client et livreur : on utilise des paramètres de requête (`/course?id=…`). Pas de middleware : la garde d'accès est un composant `AuthGate` côté client (la vraie sécurité reste la RLS).
- Le basculement fausses données / vraies données passe par `NEXT_PUBLIC_DATA_SOURCE`, lu dans un `DataProvider` : les écrans n'appellent que les interfaces de `@boro/core/data`.

## 4. Schéma de la base de données
Types énumérés : `order_status` (en_attente, livreur_trouve, arrive_ramassage, colis_recupere, en_route, livre, annule, echec), `user_role` (client, livreur, admin), `staff_permission` (super_admin, dispatch, support, comptable), `account_type` (particulier, professionnel), `vehicle_type` (moto, tricycle, voiture, bachee, camion), `driver_status` (en_attente, valide, refuse, suspendu), `offer_state` (pending, accepted, refused, expired, cancelled), `payment_method` (especes, wave, orange_money, mtn_momo, moov_money, portefeuille), `payer` (expediteur, destinataire), `stop_kind` (pickup, dropoff), `wallet_kind`, `txn_kind`, `report_status`.

| Table | Colonnes principales | Accès (RLS) |
|---|---|---|
| `profiles` | id (= auth.users), phone unique, full_name, role, staff_permission null, account_type, shop_name, commune, default_pickup_stop jsonb, rating_avg, created_at | soi-même lit/modifie nom et boutique ; rôle et permissions : jamais par l'utilisateur ; admin lit tout |
| `drivers` | id (= profiles.id), status, vehicle_type, vehicle_brand, plate, momo_number, momo_operator, emergency_name, emergency_phone, documents jsonb (chemins Storage), is_online, location geography(Point), last_seen_at, fcm_token, rating_avg, acceptance_rate, deposit_fcfa, cod_limit_fcfa (50 000), rejection_reason | le livreur lit sa ligne, modifie ses infos tant que `en_attente` ; `status`, `is_online`, `location` uniquement via RPC ; un client lit nom/photo/plaque/note du livreur assigné à sa commande active (vue `assigned_driver_public`) |
| `orders` | id, public_ref (BR-XXXXXX), client_id, driver_id, vehicle_type, status, distance_m, duration_s, price_fcfa, options jsonb, options_fcfa, commission_fcfa, driver_earning_fcfa, tip_fcfa, cod_amount_fcfa, cod_fee_fcfa, payment_method, payer, paid_at, delivery_code_hash, delivery_code_attempts, tracking_token, needs_manual, cancel_fee_fcfa, cancel_reason, scheduled_at null, created_at, accepted_at, picked_up_at, delivered_at | client : ses commandes ; livreur : celles qui lui sont attribuées ; admin : tout ; **aucun INSERT/UPDATE direct** (Edge Functions / RPC) |
| `order_stops` | id, order_id, seq, kind, point geography, landmark_text, address_text, contact_name, contact_phone | comme `orders` ; le livreur ne voit le téléphone qu'après acceptation |
| `order_events` | id, order_id, status, actor_id, actor_role, point, photo_path, note, created_at | lecture comme `orders` ; écriture seulement par `transition_order` |
| `offers` | id, order_id, driver_id, wave, sent_at, expires_at, state, responded_at ; unique(order_id, driver_id) | le livreur voit ses offres ; admin tout |
| `order_tracking` | order_id pk, driver_id, point, heading, updated_at | client de la commande et livreur ; mis à jour par `update_location` ; publié en Realtime |
| `location_pings` | driver_id, order_id null, point, recorded_at (purge à 30 jours par pg_cron) | admin seulement (preuve du trajet en cas de litige) |
| `pricing` | vehicle_type pk, base_fcfa, included_km (3), per_km_fcfa, extra_stop_fcfa, commission_pct, night_multiplier, night_start (21 h), active | lecture publique ; écriture admin |
| `app_settings` | key/value jsonb : vagues (rayons, nombre, durée), timeout manuel (5 min), solde minimum espèces (2 000), délai d'annulation gratuite (2 min), frais d'annulation (500), frais d'encaissement | lecture authentifiée ; écriture super_admin |
| `wallets` | id, owner_id null, kind (driver_main, driver_cod_debt, client_main, platform_revenue, platform_cash, seller_payable), balance_fcfa (cache), unique(owner_id, kind) | le propriétaire lit ; admin/comptable lit tout ; écriture : jamais directe |
| `transactions` | id, kind (course_prepayee, commission_especes, encaissement, reversement_encaissement, reversement_vendeur, retrait, recharge, frais_annulation, pourboire, remboursement, ajustement), order_id, idempotency_key unique, created_by, memo, created_at | lecture : propriétaires des lignes, admin |
| `transaction_lines` | id, transaction_id, wallet_id, amount_fcfa (signé) ; **somme par transaction = 0** (trigger différé) | idem |
| `payments` | id, order_id / wallet top-up, provider (cinetpay), provider_ref unique, amount_fcfa, status, raw jsonb, created_at | client lit les siens ; admin |
| `payouts` | id, driver_id ou seller_id, amount_fcfa, momo_number, status (demande, envoye, echoue), provider_ref | propriétaire lit ; comptable traite |
| `ratings` | order_id, from_id, to_id, stars 1–5, comment ; unique(order_id, from_id) | auteur insère une fois, après `livre` |
| `reports` | id, order_id, reporter_id, category, description, status, assignee_id, resolution, refund_fcfa | auteur crée/lit ; support traite |
| `saved_addresses` | id, owner_id, label (Maison, Boutique…), point, landmark_text, contact_name, contact_phone | propriétaire seulement |
| `devices` | user_id, fcm_token, platform, updated_at | propriétaire seulement |

Fonctions SQL (`security definer`, `search_path` fixé, droits `execute` limités au bon rôle) :
- `is_admin(permission?)`, `current_role()` : aides pour la RLS.
- `compute_price(vehicle, distance_m, options jsonb, at timestamptz)` → détail en FCFA entiers. **Vérité serveur du prix.**
- `transition_order(order_id, to_status, point, photo_path, note)` : vérifie acteur + transition autorisée + préconditions (photo pour `colis_recupere`, etc.), écrit `order_events`, horodate.
- `dispatch_order(order_id)` et `dispatch_tick()` : vagues (§5).
- `accept_offer(offer_id)` : `SELECT … FOR UPDATE` sur la commande ; si encore `en_attente` → attribue, offre `accepted`, autres offres `cancelled` ; sinon erreur « déjà prise ».
- `nearby_drivers(point, radius_m, vehicle, limit, exclude_order)` : `ST_DWithin`, livreur `valide`, `is_online`, `last_seen_at > now() − 60 s`, libre, pas déjà sollicité pour cette commande, solde ≥ minimum si espèces ; tri distance puis note puis taux d'acceptation.
- `update_location(point, heading)` : met à jour `drivers`, `order_tracking` (si course active) et `location_pings`.
- `set_online(bool)` : refuse si `status <> 'valide'`.
- `cancel_order(order_id, reason)` : règles d'annulation et frais.
- `post_transaction(kind, order_id, idempotency_key, lines jsonb)` : seule porte d'entrée de l'argent ; idempotente ; met à jour les soldes en cache.
- `settle_order(order_id)` : écritures à la livraison selon le mode de paiement (§5).
- `get_tracking(token)` : vue réduite publique pour le lien WhatsApp (statut, position, prénom et plaque du livreur ; aucun téléphone).

Storage (buckets privés, chemins `{uid}/…`, politiques par propriétaire, lecture admin par URL signée) : `driver-docs`, `order-photos`, `avatars`.

Migrations, dans l'ordre : `0001_extensions` (postgis, pg_cron, pg_net, pgcrypto) · `0002_enums` · `0003_profiles_drivers` · `0004_pricing_settings` · `0005_orders_stops_events` · `0006_offers_tracking` · `0007_wallets_ledger` · `0008_payments_payouts` · `0009_ratings_reports_addresses_devices` · `0010_rls` · `0011_functions_orders` · `0012_functions_dispatch` · `0013_functions_money` · `0014_storage` · `0015_cron` · `0016_realtime_publication`.

## 5. Règles métier côté serveur
**Prix** : `base + max(0, ceil(km) − included_km) × per_km` + options + arrêts, × coefficient nuit (après 21 h), arrondi à l'entier. Moto 10 km = 1 000 + 7 × 150 = **2 050 FCFA**. Commission = `round(prix × pct / 100)` ; gain livreur = prix − commission (2 050 à 18 % → 369 / 1 681). Le devis (`quote`) renvoie un `quote_id` signé, valable 10 min ; `create-order` le revérifie et recalcule.

**Machine d'états** (identique en TS et SQL) :
- en_attente → livreur_trouve | annule
- livreur_trouve → arrive_ramassage | annule | en_attente (livreur se désiste → redispatch)
- arrive_ramassage → colis_recupere | annule
- colis_recupere → en_route
- en_route → livre | echec
- livre, annule, echec : finaux.

**Dispatch (diffusion)** : à la création, `dispatch_order` lance la vague 1 tout de suite (3 livreurs, 3 km, 20 s). `pg_cron` exécute `dispatch_tick()` toutes les 5 s : offres expirées → `expired` ; vague 2 (5 livreurs, 6 km) ; vague 3 (10 km, jusqu'à 8 livreurs, renouvelée tant qu'il en reste), et le client est invité à ajouter un bonus ; à 5 min : `needs_manual = true`, alerte Realtime dans l'admin, message au client. Chaque offre déclenche `notify` (push FCM data haute priorité) via `pg_net`. Le premier `accept_offer` gagne. Courses programmées (V2) : dispatch à `scheduled_at − 45 min`.

**Annulation** : client gratuite si < 2 min après création ou statut `en_attente` ; sinon 500 FCFA versés au livreur ; interdite à partir de `colis_recupere`.

**Livraison** : code à 4 chiffres généré à la création, stocké haché (`crypt`), envoyé par SMS au destinataire ; 5 essais maximum puis appel au support. Photo obligatoire au ramassage et à la remise. « Destinataire absent » → `echec` (photo + position).

**Argent (tranche 5)**, toujours via `post_transaction`, idempotent :
- Prépayé (mobile money) : `platform_cash +prix` à la confirmation du webhook ; à `livre` : `driver_main +gain`, `platform_revenue +commission`.
- Espèces : à `livre` : `driver_main −commission`, `platform_revenue +commission`.
- Encaissement (comptes pro) : à `livre` : `driver_cod_debt −montant`, `seller_payable +(montant − frais livraison si payés par le destinataire − frais d'encaissement)` ; reversement du livreur → solde la dette ; reversement au vendeur sous 24 h → `payouts`. Encours > `cod_limit_fcfa` : le livreur ne reçoit plus de courses avec encaissement.
- Solde minimum 2 000 FCFA pour les courses en espèces (filtre du dispatch).
- Webhook CinetPay : signature vérifiée, puis **revérification du statut par l'API CinetPay**, idempotence par `provider_ref`.

## 6. Edge Functions
| Fonction | Appelée par | Rôle |
|---|---|---|
| `quote` | client | Distance par Google Routes (cache 24 h par paire de points arrondis), `compute_price`, renvoie détail + `quote_id` signé |
| `create-order` | client, admin | Valide (zod), revérifie le devis, crée order + stops + code + jeton de suivi, `dispatch_order`, SMS au destinataire |
| `offer-respond` | livreur | Accepter (`accept_offer`) ou refuser ; met à jour le taux d'acceptation |
| `order-action` | livreur, client | Transitions (`transition_order`) et annulation (`cancel_order`) ; idempotent par `client_event_id` |
| `verify-delivery` | livreur | Vérifie le code, exige la photo, confirme le montant encaissé, passe à `livre`, `settle_order` |
| `upload-url` | toutes | URL signée d'envoi vers Storage avec chemin imposé par le serveur |
| `notify` | serveur (pg_net) | Push FCM v1 (compte de service en secret) et SMS |
| `payments-init` / `payments-webhook` | client / CinetPay | Paiement mobile money |
| `payout-request` | livreur, comptable | Demande et exécution de retrait |
| `admin-action` | admin | Valider/refuser un livreur, attribuer à la main, rembourser, ajuster (journalisé) |

Tests de parité :
- `packages/core/test/fixtures/pricing_cases.json` est lu par Vitest **et** transformé par `pnpm gen:pricing-tests` en `backend/supabase/tests/pricing_cases.sql` (pgTAP). Les deux implémentations doivent donner les mêmes montants.
- Un test de types vérifie que `ORDER_STATUSES` correspond exactement à `Database['public']['Enums']['order_status']` (types générés), idem pour rôles et véhicules ; la table des transitions TS est comparée à une table SQL `order_transitions` par un test pgTAP généré de la même façon.

## 7. Écrans par appli
Légende : **[MVP]** ou **[V2]**. Les routes client/livreur utilisent des paramètres de requête (export statique).

### Appli Client (`apps/client`)
| Route | Écran |
|---|---|
| `/connexion` | Numéro +225 [MVP] |
| `/connexion/code` | Code SMS à 6 chiffres, renvoi après 60 s [MVP] |
| `/inscription` | Particulier ou Professionnel, nom ; pro : boutique, commune, adresse de ramassage [MVP] |
| `/accueil` | Carte centrée sur la position, champs Départ / Arrivée, favoris et derniers destinataires [MVP] ; « + Ajouter un arrêt » [V2] |
| `/adresse?pour=depart\|arrivee` | Point sur la carte, repère en texte, nom et téléphone du contact, enregistrer comme favori [MVP] |
| `/vehicule` | Cartes véhicules avec charge et prix (moto seule active au MVP) |
| `/details` | Quand (maintenant [MVP] / programmé [V2]), catégorie, photo facultative, options, montant à encaisser (pro), note au livreur |
| `/recapitulatif` | Prix détaillé, objets interdits, mode de paiement (espèces [MVP T2], mobile money [T5]), payeur, bouton Commander |
| `/recherche?id=` | « On cherche un livreur… », annuler, augmenter le pourboire après 2 min |
| `/course?id=` | Livreur trouvé (photo, nom, note, plaque), carte en direct, frise des statuts, Appeler, partager le suivi WhatsApp, annuler si autorisé |
| `/course/fin?id=` | Reçu, note 1–5, pourboire, Signaler un problème |
| `/signaler?id=` | Catégorie + description + photo |
| `/historique`, `/historique/detail?id=` | Courses passées |
| `/adresses` | Adresses enregistrées |
| `/portefeuille` | Solde, mouvements, recharge [T5] |
| `/profil`, `/aide` | Profil, déconnexion, WhatsApp support |
| `/pro/encaissements` | Encaissements en attente et reversés [T5] ; `/pro/statistiques`, import Excel [V2] |
| `/suivi?t=` | Page publique de suivi pour le destinataire (version web sur Vercel, sans connexion) |

### Appli Livreur (`apps/livreur`)
| Route | Écran |
|---|---|
| `/connexion`, `/connexion/code` | Téléphone + code |
| `/inscription?etape=1..7` | Identité · selfie en direct · CNI recto/verso · permis · véhicule (type, marque, plaque, photos, carte grise, assurance) · mobile money · contact d'urgence ; reprise possible, envoi des photos compressées une par une |
| `/attente` | « En attente de validation » ou motif du refus et correction |
| `/accueil` | Gros bouton En ligne / Hors ligne, gains et courses du jour, carte ; zones chaudes [V2] |
| `/proposition?id=` | Plein écran : distance au ramassage, trajet total, véhicule, gain net, montant à encaisser, compte à rebours 20 s, Accepter / Refuser |
| `/course?id=` | Étape courante : Naviguer (ouvre Google Maps), Appeler l'expéditeur/destinataire, Arrivé au ramassage → Colis récupéré (photo) → En route |
| `/course/livraison?id=` | Code à 4 chiffres, photo de remise, confirmation du montant encaissé ; « Destinataire absent » |
| `/course/fin?id=` | Gain de la course, note du client |
| `/gains` | Portefeuille, solde, mouvements, retrait vers mobile money [T5] |
| `/encaissements` | Argent dû, reverser par Wave [T5] |
| `/historique`, `/profil`, `/aide` | — ; bouton d'alerte [V2] |

### Back-office (`apps/admin`)
| Route | Écran | Permission |
|---|---|---|
| `/login` | Connexion téléphone, réservée aux admins | — |
| `/` | Tableau de bord : courses du jour, en attente, alertes « sans livreur » | toutes |
| `/carte` | Livreurs en ligne et courses en cours, couleur par statut | dispatch |
| `/commandes`, `/commandes/[id]`, `/commandes/nouvelle` | Liste en direct + filtres, détail (événements, photos, trajet), attribution manuelle, annulation, commande reçue par téléphone | dispatch |
| `/livreurs`, `/livreurs/en-attente`, `/livreurs/[id]` | Validation des documents (URL signées), suspension, notes, gains, caution | dispatch |
| `/clients`, `/clients/[id]` | Comptes, historique, pros | support |
| `/tarifs`, `/zones` | Grille `pricing`, réglages ; zones [V2] | super_admin |
| `/finances` | Paiements reçus, portefeuilles, encaissements à reverser, reversements vendeurs, retraits, export CSV | comptable |
| `/support`, `/support/[id]` | Signalements avec preuves, remboursement | support |
| `/statistiques` | Courses/jour, délai de prise en charge, annulations, CA, meilleurs livreurs | super_admin |
| `/parametres` | `app_settings`, comptes de l'équipe | super_admin |
| `/promotions`, `/notifications` | [V2] | — |

## 8. Ordre exact des tâches
Chaque tâche indique ses dossiers autorisés, se termine par `pnpm lint && pnpm test && pnpm build` vert et un commit. Une conversation et une branche par phase.

### Phase 0 – Préparation et squelette
- 0.1 (toi) Installer Node 22 LTS, pnpm, Git, Docker Desktop, Supabase CLI, Android Studio + émulateur ; créer les comptes Supabase (région UE), Google Cloud, Firebase, Vercel, Twilio (test).
- 0.2 Racine : pnpm-workspace, turbo.json, tsconfig.base, ESLint (avec la règle anti-import entre applis), Prettier, scripts. *Racine.*
- 0.3 `packages/ui` : preset Tailwind, `BigButton`, `Card`, `Logo` + tests Vitest. *packages/ui.*
- 0.4 `packages/core` : squelette, `status.ts`, `roles.ts`, `vehicles.ts`, `pricing.ts`, `money.ts`, `phone.ts` + tests (2 050 FCFA, arrondi au km supérieur, nuit, transitions interdites, normalisation +225). *packages/core.*
- 0.5 Créer les trois applis Next.js avec un écran d'accueil utilisant `@boro/ui` ; `output: 'export'` pour client et livreur. *apps/\*.*
- 0.6 Capacitor dans client et livreur (`ci.boro.client`, `ci.boro.livreur`), build Android qui démarre sur l'émulateur. *apps/client, apps/livreur.*
- 0.7 **Spike technique sur un vrai téléphone Android** (branche jetable) : GPS en arrière-plan écran éteint pendant 15 min, et notification FCM qui sonne fort en plein écran téléphone verrouillé. Si ça échoue, on décide ici (plugin payant Transistorsoft, ou plugin natif maison) avant d'aller plus loin. *apps/livreur.*

### Phase 1 – Écrans statiques (à partir des captures)
- 1.1 Compléter `packages/ui` d'après les captures : `PriceTag`, `StatusBadge`, `StatusTimeline`, `PhoneInput`, `OtpInput`, `Countdown`, `StarRating`, `BottomSheet`, `OfflineBanner`, `EmptyState`, `MapView` (placeholder image, vraie carte en phase 2).
- 1.2 Client : écrans connexion → inscription → accueil → adresse → véhicule → détails → récapitulatif.
- 1.3 Client : recherche → course → fin → signaler → historique → adresses → portefeuille → profil.
- 1.4 Livreur : connexion → inscription (7 étapes) → attente → accueil.
- 1.5 Livreur : proposition → course → livraison → fin → gains → encaissements → historique.
- 1.6 Admin : gabarit (menu latéral) + tableau de bord, commandes, détail, livreurs en attente, détail livreur.
- 1.7 Admin : carte, tarifs, finances, support, statistiques, paramètres.
Contrôle : chaque écran lisible en 360 × 640 px (Playwright, captures).

### Phase 2 – Interactif avec fausses données
- 2.1 `packages/core/data` : interfaces + implémentation `mock` (20 commandes, 10 livreurs autour d'Abidjan, 5 clients), persistance en `localStorage`, latence simulée de 300–1 500 ms.
- 2.2 `DataProvider` et `AuthGate` dans chaque appli ; TanStack Query branché.
- 2.3 Client : parcours de commande complet sur fausses données (brouillon Zustand, prix calculé par `pricing.ts` en mode mock), Google Maps réel pour poser les points.
- 2.4 Livreur : En ligne simulé, proposition simulée avec compte à rebours, étapes de course.
- 2.5 Admin : listes, filtres, validation livreur, attribution manuelle sur données mock.
- 2.6 Tests : navigation (toutes les routes répondent), Playwright du parcours client complet en mock.

### Phase 3 – Base de données Supabase
- 3.1 `supabase init` dans `backend/`, migrations 0001–0009 (tables, énumérations, index GIST sur les positions). *backend/.*
- 3.2 Migration 0010 RLS + tests pgTAP par table (client A ne voit pas les commandes de client B, livreur ne voit que ses offres, etc.).
- 3.3 Fonctions SQL commandes : `compute_price`, `transition_order`, `cancel_order` + tests (fixtures de prix générées, transitions).
- 3.4 Dispatch : `nearby_drivers`, `dispatch_order`, `dispatch_tick`, `accept_offer`, `update_location`, `set_online`, cron + tests (deux acceptations simultanées : un seul gagne ; livreur non validé ne passe pas En ligne).
- 3.5 Storage + publication Realtime (`orders`, `order_tracking`, `offers`).
- 3.6 `seed.sql` : grille de prix du PDF, réglages, comptes de démo (local seulement).
- 3.7 `supabase gen types` → `packages/core/src/types/database.ts` ; tests de parité statuts/rôles/véhicules.
- 3.8 Implémentation `supabase` des interfaces de `@boro/core/data` (lecture seule d'abord).

### Phase 4 – Authentification et rôles
- 4.1 Supabase Auth téléphone + Send SMS Hook ; trigger qui crée `profiles` (rôle `client` par défaut ; rôle `livreur` uniquement via l'inscription dans l'appli Livreur, contrôlée par une Edge Function ; `admin` attribué à la main).
- 4.2 `AuthApi` dans core : envoi du code, vérification, session persistée (Capacitor Preferences), déconnexion.
- 4.3 Client et livreur : `AuthGate` (redirections selon session et profil) ; un compte client qui ouvre l'appli Livreur voit « inscris-toi comme livreur ».
- 4.4 Admin : middleware `@supabase/ssr`, refus si `role <> 'admin'`, menu selon `staff_permission`.
- 4.5 Tests : RLS par rôle, redirections, admin inaccessible à un client.

### Phase 5 – Tranches (client + livreur ensemble)
**Tranche 1 – Connexion et inscription**
- T1.1 Client : inscription Particulier/Pro écrit `profiles`.
- T1.2 Livreur : inscription en 7 étapes, `upload-url`, compression des photos (≤ 300 Ko), statut `en_attente`.
- T1.3 Admin : validation/refus via `admin-action`, documents par URL signées, motif de refus visible dans l'appli Livreur.
- T1.4 Test de bout en bout : inscription livreur → validation → `set_online` autorisé.

**Tranche 2 – Commande et dispatch**
- T2.1 `quote` (Google Routes + cache) et écran récapitulatif branché.
- T2.2 `create-order` (espèces seulement) + écran recherche en Realtime.
- T2.3 Livreur : En ligne réel, GPS en arrière-plan toutes les 10 s via `update_location`, enregistrement du token FCM.
- T2.4 `notify` + proposition qui sonne, `offer-respond`.
- T2.5 Client : « Livreur trouvé » ; admin : commandes en direct, alerte « sans livreur », attribution manuelle.
- T2.6 Test : 3 livreurs simulés (script `pnpm sim:drivers` qui envoie des positions) ; vagues et expiration vérifiées.

**Tranche 3 – Suivi en direct**
- T3.1 Livreur : étapes avec photo au ramassage, Naviguer, Appeler ; file d'attente hors ligne des actions (rejouées avec `client_event_id`).
- T3.2 Client : carte en direct (`order_tracking`), frise, annulation selon les règles.
- T3.3 Page publique `/suivi?t=` + partage WhatsApp (`https://wa.me/?text=`).
- T3.4 Admin : carte en direct.

**Tranche 4 – Preuve et notes**
- T4.1 Code à 4 chiffres (SMS), `verify-delivery`, photo de remise, « Destinataire absent ».
- T4.2 Notes dans les deux sens, pourboire (enregistré, versé en T5), signalements.
- T4.3 Admin : support avec preuves (événements, photos, trajet `location_pings`).

**Tranche 5 – Argent**
- T5.1 Grand livre : `post_transaction`, `settle_order`, tests pgTAP de chaque scénario (prépayé, espèces, encaissement, annulation avec frais, pourboire, webhook reçu deux fois, sommes nulles).
- T5.2 CinetPay sandbox : `payments-init`, `payments-webhook`, choix du moyen de paiement côté client.
- T5.3 Portefeuille livreur, solde minimum dans le dispatch, `payout-request`.
- T5.4 Encaissement à la livraison (pro), dette du livreur, plafond, reversement au vendeur.
- T5.5 Admin : Finances + export CSV.

### Phase 6 – Landing page (`apps/site`, après accord)
- 6.1 Page clients (prix, véhicules, vendeurs en ligne, lien Play Store, WhatsApp).
- 6.2 Page « Devenir livreur » (arguments, formulaire de contact ou lien vers l'appli Livreur).

### Phase 7 – Durcissement et lancement
- 7.1 Revue sécurité : chaque table a RLS, chaque fonction `security definer` a `search_path` fixé et des droits limités, aucune clé secrète côté appli (`grep` des secrets dans `out/`), Supabase Security Advisor sans alerte.
- 7.2 Pertes de connexion : bannière hors ligne, retry TanStack Query, file d'actions livreur, reprise d'une course en cours après redémarrage du téléphone.
- 7.3 Performance : bundle < 300 Ko JS par écran initial, carte chargée à la demande, test sur Android d'entrée de gamme en 3G simulée.
- 7.4 Déploiement Vercel (admin, client web, site), projet Supabase de production, migrations appliquées par CI (GitHub Actions : lint, test, build, `supabase test db`).
- 7.5 Play Store test interne (AAB signés, politiques : localisation en arrière-plan justifiée, full-screen intent déclaré), test avec 3–4 livreurs et 10 clients pendant 2 semaines, relecture RLS et argent par un développeur expérimenté.

## 9. Risques techniques et parades
| Risque | Parade |
|---|---|
| GPS coupé écran éteint (Android tue la WebView, économie de batterie Xiaomi/Tecno/Infinix) | Spike 0.7 sur vrai téléphone ; service au premier plan ; écran d'aide pour désactiver l'optimisation de batterie ; plan B plugin Transistorsoft ou natif |
| Sonnerie qui ne réveille pas le téléphone | Messages FCM **data** haute priorité, canal Android à son personnalisé, full-screen intent (plugin natif), test dès 0.7 |
| Deux livreurs acceptent en même temps | `accept_offer` avec verrou ligne + test de concurrence pgTAP |
| Prix ou statut falsifié depuis l'appli | Aucun INSERT/UPDATE direct ; prix recalculé serveur ; transitions vérifiées en SQL |
| Fuite ou erreur d'argent | Grand livre en partie double, sommes nulles, idempotence, webhook revérifié auprès de CinetPay, tests de chaque scénario, relecture humaine |
| Export statique Next.js (pas de `[id]`, pas de middleware, pas d'API) | Paramètres de requête, `AuthGate` client, logique dans Supabase ; règle écrite dans CLAUDE.md |
| Coût Google Maps / Routes | Routes appelé seulement par `quote` avec cache ; clé navigateur restreinte à Maps JS + quotas ; plan B MapLibre + OSM |
| Adresses sans nom de rue | Point sur la carte obligatoire + repère texte + contact ; lien de confirmation de position au destinataire [V2] |
| Réseau lent, coupures | Bundle léger, photos compressées, file d'actions rejouée, TanStack Query avec retry, Realtime qui se reconnecte et relit l'état |
| Coût et délivrabilité des SMS | Send SMS Hook pour changer de fournisseur ; limite d'envoi par numéro ; OTP WhatsApp plus tard |
| Faux comptes livreur | Selfie caméra uniquement, documents vérifiés à la main, session d'accueil au bureau |
| Dérive entre TS et SQL | Fixtures communes, types générés, tests de parité dans `pnpm test` |
| Mélange client / livreur | Règle ESLint bloquante, une tâche = des dossiers précis, deux identifiants d'appli distincts |
| Protection des données (ARTCI) | Téléphones visibles seulement quand nécessaire, purge des positions à 30 jours, documents en bucket privé |

## 10. Vérification
- À chaque tâche : `pnpm lint`, `pnpm test`, `pnpm build` (Turborepo, toutes les applis) ; dès la phase 3 : `supabase db reset && supabase test db` et `deno test` dans `backend/supabase/functions`.
- À chaque tranche, test de bout en bout local : `supabase start` ; client sur émulateur 1, livreur sur émulateur 2 ou un téléphone (position simulée près du départ) ; admin sur `pnpm --filter admin dev`. Parcours : inscription livreur → validation → En ligne → commande → sonnerie → acceptation → 3 étapes → code + photo → `livre` → notes → écritures du portefeuille correctes.
- Avant le lancement : Playwright du parcours client web et de l'admin en CI, test réel 2 semaines, Play Store test interne.
