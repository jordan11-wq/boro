# Guide de déploiement & lancement – Bôrô (Phase 7)

Ce guide regroupe les étapes finales pour passer de la prévisualisation web au pilote terrain à Abidjan.

## 1. Base de données & Edge Functions Supabase (Production)

> **Prérequis compte Supabase** : le plan gratuit limite à 2 projets actifs par organisation. Avant de créer le projet `Bôrô Production` en région `eu-west-1` ou `eu-central-1`, libérer un emplacement libre ou passer l'organisation en plan Pro.

1. Créer le projet Supabase en région UE (`eu-west-1` ou `eu-central-1`).
2. Appliquer les 18 migrations SQL (`backend/supabase/migrations/0001_extensions.sql` → `0018_api_routes_payouts.sql`).
3. Configurer les secrets des Edge Functions (`supabase secrets set`) :
   - `ALLOWED_ORIGINS=https://boro-site.vercel.app,https://boro-client.vercel.app,https://boro-livreur.vercel.app,https://boro-admin.vercel.app`
   - `GOOGLE_ROUTES_API_KEY` (ou `OPENROUTESERVICE_API_KEY` gratuit jusqu'à 2 000 trajets/jour)
   - `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` (OTP SMS + code 4 chiffres)
   - `CINETPAY_API_KEY`, `CINETPAY_SITE_ID`, `CINETPAY_WEBHOOK_SECRET` (Wave / Orange Money / MTN MoMo / Moov Money)
   - `FCM_SERVICE_ACCOUNT_JSON` (sonnerie push haute priorité livreur)
   - `NOTIFY_INTERNAL_SECRET` (secret aléatoire partagé avec `pg_net`)
4. Déployer les 11 Edge Functions (`quote`, `create-order`, `offer-respond`, `order-action`, `verify-delivery`, `upload-url`, `notify`, `payments-init`, `payments-webhook`, `payout-request`, `admin-action`).
5. Exécuter `Supabase Security Advisor` et vérifier qu'aucune alerte critique n'apparaît.
6. Sur Vercel (`boro-client`, `boro-livreur`, `boro-admin`), renseigner :
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_GOOGLE_MAPS_KEY` (restreinte HTTP referrer + Maps JS API uniquement)
   - `NEXT_PUBLIC_DATA_SOURCE=supabase`

## 2. Applications Android & Play Store (Test interne – Phase 7.5)

### Générer les AAB signés
```bash
# Client (ci.boro.client)
pnpm --filter @boro/client cap:build:android
cd apps/client/android && ./gradlew bundleRelease

# Livreur (ci.boro.livreur)
pnpm --filter @boro/livreur cap:build:android
cd apps/livreur/android && ./gradlew bundleRelease
```

### Déclarations obligatoires Google Play Console
- **`ci.boro.livreur`** :
  - **Localisation en arrière-plan (`ACCESS_BACKGROUND_LOCATION`)** : justifiée par l'attribution des courses proches et le suivi GPS en direct des livraisons en cours avec notification persistante visible.
  - **Full-Screen Intent (`USE_FULL_SCREEN_INTENT`)** : justifiée par l'alerte sonore urgente de proposition de course (compte à rebours de 20 secondes).
- **Spike terrain obligatoire (0.7)** avant ouverture du test interne :
  - Tester sur un vrai téléphone Android (Xiaomi / Tecno / Infinix) écran verrouillé pendant 15 min : vérifier la continuité des pings GPS et la sonnerie plein écran FCM.

## 3. Protocole Pilote (2 semaines à Abidjan)
- **Zone** : Port-Bouët, Marcory, Koumassi, Treichville.
- **Échantillon** : 3 à 4 livreurs validés au bureau + 10 clients / vendeurs en ligne.
- **Indicateurs suivis dans `/statistiques`** : courses/jour, délai moyen d'acceptation (< 2 min), taux d'annulation, litiges, parité exacte des écritures du grand livre (`Finances` + export CSV).
