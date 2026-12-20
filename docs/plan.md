# Plan de l'application de livraison (type Lalamove) – Côte d'Ivoire

*Source : document de James Jordan, 8 déc. 2026. Nom retenu : **Bôrô**.*

## Le projet en une phrase
Une plateforme 100 % livraison : un client (particulier ou commerçant) commande un livreur en moto, tricycle, voiture ou camion, voit le prix avant de valider, suit la course en direct et paie en mobile money ou en espèces. Pas de transport de personnes, pas de restaurants.

### Le modèle Lalamove
- Le client saisit une adresse de départ et une ou plusieurs adresses d'arrivée.
- Il choisit un véhicule selon la taille du colis.
- Le prix s'affiche tout de suite, calculé sur la distance et le véhicule.
- La commande est envoyée aux livreurs indépendants les plus proches ; le premier qui accepte la prend.
- Suivi GPS en direct, preuve de livraison, note du livreur.
- Les livreurs sont indépendants avec leur propre véhicule ; la plateforme prend une commission.

### Les 5 points forts
1. **Que de la livraison** : appli simple, livreurs formés pour ça.
2. **Tous les véhicules**, y compris tricycle (moto-cargo), bâchée et camion.
3. **Fait pour les vendeurs en ligne** (Facebook, TikTok, WhatsApp) : encaissement à la livraison, multi-arrêts, tableau de bord.
4. **Commande aussi par WhatsApp.**
5. **Abidjan d'abord**, puis Bouaké, Yamoussoukro, San-Pedro, Daloa, Man.

## Le squelette : 3 applications et 1 serveur
- **Appli Client** : commander et payer, suivre le livreur (Android, iPhone, web).
- **Appli Livreur** : se mettre En ligne, accepter et livrer, être payé (Android).
- **Back-office (web)** : carte, commandes, livreurs, finances, support, tarifs.
- **Serveur central** : calcul des prix, dispatch, positions GPS en direct, portefeuilles, notifications.
- **Services externes** : mobile money (Wave, Orange, MTN, Moov), cartes et GPS, SMS et WhatsApp.

Client et livreur ne se parlent jamais directement : tout passe par le serveur. Une entreprise, un serveur, deux applis sur le Play Store (« Bôrô » et « Bôrô Livreur ») + le back-office, même base de données, code partagé.

## Parcours client
**Écran 0 – Inscription** : numéro +225 → code SMS/WhatsApp (pas d'e-mail obligatoire) ; nom ; type de compte Particulier ou Professionnel ; pour un pro : nom de la boutique, commune, adresse de ramassage habituelle.

**Écran 1 – Accueil = la carte** : carte centrée sur le client ; champs Départ et Arrivée ; « + Ajouter un arrêt » (jusqu'à 10 pour les vendeurs) ; favoris (Maison, Boutique, derniers destinataires).

**Écran 2 – Les adresses** (beaucoup de rues sans nom) : point posé sur la carte (le plus fiable) ; repère en texte (« Gonzagueville, derrière la pharmacie Sainte-Anne, portail bleu ») ; nom et numéro du contact sur place ; lien de position partagé par WhatsApp. *Astuce* : le destinataire reçoit un SMS/WhatsApp avec un lien pour confirmer sa position exacte.

**Écran 3 – Choix du véhicule** : cartes horizontales avec icône, taille max, poids max et prix.

**Écran 4 – Détails** : maintenant ou programmé ; catégorie du colis + photo facultative ; options payantes (aide au chargement, aller-retour, fragile, glacière) ; montant à encaisser à la livraison ; note au livreur.

**Écran 5 – Récapitulatif et paiement** : prix détaillé, **fixe** (pas de négociation) ; Wave, Orange Money, MTN MoMo, Moov Money, carte ou espèces (payé par l'expéditeur ou le destinataire) ; bouton **Commander**.

**Écran 6 – Recherche du livreur** : animation ; après 2 min, possibilité d'augmenter le pourboire ou d'annuler gratuitement.

**Écran 7 – Livreur trouvé et suivi** : photo, nom, note, véhicule, plaque ; Appeler / Message (numéros masqués) ; statuts En route vers le ramassage → Arrivé → Colis récupéré → En route → Livré ; lien de suivi partageable par WhatsApp.

**Écran 8 – Livraison et preuve** : code à 4 chiffres reçu par SMS par le destinataire ; photo du colis remis ; confirmation du montant encaissé.

**Écran 9 – Fin** : reçu, note (1 à 5 étoiles), pourboire, « Signaler un problème ».

**Menu** : historique, adresses, portefeuille, codes promo, parrainage, aide WhatsApp. Pour les pros : import Excel, solde des encaissements, statistiques.

## Côté livreur
Le livreur a sa propre appli : il s'inscrit, il est vérifié, puis quand il appuie sur « En ligne » son téléphone envoie sa position et il reçoit les commandes proches. C'est l'appli qui sonne.

**Recrutement** : gares et stationnements (Adjamé, Abobo, Yopougon, Koumassi, Port-Bouët), marchés (Adjamé Forum, Treichville, Abobo), groupes WhatsApp/Facebook, parrainage (bonus après 20 courses), partenaires de flotte. Argument : « Des courses tous les jours sans chercher de client, prix connu d'avance, paiement chaque jour sur ton Wave. »

**Inscription** : téléphone + code ; selfie en direct ; CNI ou passeport recto-verso ; permis ; véhicule (type, marque, plaque, photos, carte grise, assurance) ; numéro mobile money ; contact d'urgence.

**Validation** : l'admin vérifie (En attente → Validé ou Refusé) ; session d'accueil d'1 h au bureau (appli, règles, contrôle du véhicule, sac/gilet) ; caution facultative de 10 000 à 20 000 FCFA pour l'encaissement.

**En ligne** : gros bouton En ligne / Hors ligne ; position GPS toutes les 5 à 10 s ; carte des zones de demande, gains du jour, nombre de courses.

**Recevoir une course** : sonnerie forte + vibration même verrouillé ; distance jusqu'au ramassage, trajet total, véhicule, gain net, montant à encaisser ; **20 secondes** pour Accepter ou Refuser, sinon la course part au suivant ; une fois acceptée, itinéraire et bouton Appeler l'expéditeur.

**Faire la course** : Arrivé au ramassage → photo du colis → Colis récupéré → navigation → code à 4 chiffres + photo → encaissement confirmé → Course terminée.

**Être payé** : gain (prix − commission) crédité sur le portefeuille ; retrait quotidien vers Wave / Orange Money ; si espèces, la commission est débitée du portefeuille.

**Sans smartphone** : dispatch manuel dans le back-office (détails envoyés par WhatsApp/SMS), ou smartphone prêté remboursé sur les gains.

## Le dispatch
1. **Filtrer** : en ligne, libres (ou finissant une course tout près), bon véhicule, compte validé, solde suffisant si espèces.
2. **Classer** par distance réelle jusqu'au ramassage, puis note et taux d'acceptation.
3. **Vague 1** : 3 meilleurs dans 3 km, 20 s. Le premier qui accepte la prend.
4. **Vague 2** : 6 km, 5 livreurs.
5. **Vague 3** : 10 km, le client est invité à ajouter un bonus.
6. **Échec après 5 min** : alerte à l'opérateur, qui appelle des livreurs. Le client est prévenu.

Courses programmées : recherche 30 à 60 min avant (plus tôt pour un camion).

Modes : **diffusion** (« le premier qui accepte », au lancement) puis **attribution** (un seul livreur à la fois, plus tard).

Règles : trop de refus/annulations → baisse de priorité puis suspension ; bonus heures de pointe (7–9 h, 17–20 h) et zones éloignées ; livreurs favoris ; regroupement de commandes d'une même zone.

## Véhicules et grille tarifaire
Prix = forfait (inclut 3 km) + prix par km supplémentaire. Hypothèses à tester (marché : 1 500 à 2 500 FCFA la livraison à Abidjan).

| Véhicule | Usage | Charge max | Forfait (3 km) | Par km en plus |
|---|---|---|---|---|
| Moto | documents, vêtements, petits colis | 20 kg, sac 50×40×40 cm | 1 000 FCFA | 150 FCFA |
| Tricycle | sacs de riz, cartons, marché | 300 kg | 2 500 FCFA | 250 FCFA |
| Voiture | colis fragiles, cartons, gâteaux | 100 kg | 3 000 FCFA | 300 FCFA |
| Bâchée | petit déménagement, électroménager | 1,5 t | 10 000 FCFA | 500 FCFA |
| Camion | déménagement, matériaux | 5 à 10 t | sur devis | sur devis |

Exemple : moto 10 km = 1 000 + 7 × 150 = **2 050 FCFA**.

**Suppléments** : arrêt supplémentaire + 300 (moto) à + 1 000 FCFA (bâchée) ; attente au-delà de 10 min : + 100 FCFA par 5 min ; aide au chargement + 2 000 FCFA ; nuit (après 21 h) et forte demande × 1,2 à × 1,5, affiché avant ; encaissement 1 à 2 % ou forfait (200 FCFA) ; aller-retour + 60 % du prix aller.

**Zones** : distance réelle par la route (API de cartes), pas à vol d'oiseau. Forfaits par commune pour les vendeurs.

**Interurbain (phase 2)** : bâchée/camion sur devis, ou partenariat avec les compagnies de cars.

## Paiements
| Moyen | Comment | Remarque |
|---|---|---|
| Wave, Orange Money, MTN MoMo, Moov Money | agrégateur (CinetPay, PayDunya, FedaPay) | argent sur le compte de la société |
| Carte bancaire | même agrégateur | utile pour les entreprises |
| Portefeuille de l'appli | recharge à l'avance | idéal pour les vendeurs |
| Espèces | payé au livreur | indispensable au début |
| Facture mensuelle | entreprises sous contrat | phase 2 |

**Portefeuille du livreur** : mobile money → gain crédité ; espèces → commission débitée ; solde minimum (ex. 2 000 FCFA) pour recevoir des courses en espèces ; retrait quotidien.

**Encaissement à la livraison** : le vendeur indique le montant ; le livreur encaisse ; le montant devient « argent dû par le livreur », à reverser le jour même ; la société reverse au vendeur sous 24 h moins les frais ; plafond par livreur (ex. 50 000 FCFA au début).

**Remboursements** : annulation gratuite les 2 premières minutes, puis frais (ex. 500 FCFA au livreur) ; course ratée par la faute du livreur → remboursement sur le portefeuille du client.

## Sécurité, confiance et litiges
Livreurs vérifiés ; preuves à chaque étape (photos, code, trajet GPS) ; numéros masqués ; objets interdits affichés ; assurance colis en option (~1 % de la valeur) ; bouton d'alerte livreur ; notes dans les deux sens.

**Litige** : signalement depuis la course → ticket avec preuves → réponse sous 24 h → cas graves : blocage, retenue sur caution, plainte.

## Back-office
Modules : carte en direct ; commandes (réattribution, annulation, création par téléphone/WhatsApp) ; livreurs (validation, documents, suspensions, cautions) ; clients et vendeurs ; tarifs et zones ; finances ; support ; promotions ; statistiques ; notifications groupées.
Rôles : Super-admin, Opérateur dispatch, Agent support, Comptable.

## Modèle économique
| Source | Montant |
|---|---|
| Commission par course | 15 à 20 % |
| Frais d'encaissement | 1 à 2 % ou forfait |
| Options | commission dessus |
| Abonnement vendeurs pro | ex. 10 000 FCFA/mois (phase 2) |
| Contrats entreprises | facture mensuelle (phase 2) |

Exemple : course de 2 050 FCFA à 18 % → ~370 FCFA pour la plateforme, 1 680 FCFA pour le livreur. 1 000 courses/jour ≈ 370 000 FCFA/jour.

## MVP (version 1)
- Inscription client et livreur par téléphone
- Commande moto, un seul arrêt, prix automatique
- Dispatch par diffusion + suivi GPS
- Paiement espèces + Wave/Orange Money
- Encaissement à la livraison pour les vendeurs
- Code de livraison + photo
- Back-office : carte, commandes, validation des livreurs, finances simples

Repoussé en V2 : tricycle, voiture, bâchée, camion, multi-arrêts, courses programmées, commande WhatsApp, iPhone, abonnements.

## Structure du projet
Voir CLAUDE.md. Tables : `profiles`, `drivers`, `orders`, `order_stops`, `order_events`, `offers`, `wallets`, `transactions`, `pricing`.

Statuts : `en_attente → livreur_trouve → arrive_ramassage → colis_recupere → en_route → livre`, avec `annule` possible avant `colis_recupere` et `echec` (destinataire absent) après.

## Plan de construction
- **Étape 1** : squelette du monorepo.
- **Étape 2** : migrations Supabase + RLS, modèles et calcul du prix dans packages/core, tests (moto 10 km = 2 050 FCFA).
- **Tranche 1** : connexion par téléphone, inscription livreur, validation admin.
- **Tranche 2** : commande client, En ligne livreur, dispatch par vagues, acceptation, attribution manuelle.
- **Tranche 3** : suivi en direct, annulation, carte admin.
- **Tranche 4** : code à 4 chiffres, photo, Destinataire absent, notes, signalements.
- **Tranche 5** : CinetPay, portefeuilles, encaissement, page Finances.

## Feuille de route
1. Mois 1 – test sans appli (WhatsApp Business, 10 livreurs, 20 vendeurs, tableur).
2. Mois 2 à 4 – construction du MVP.
3. Mois 5 – pilote : Port-Bouët, Marcory, Koumassi, Treichville ; 30 à 50 livreurs.
4. Mois 6 à 9 – tout Abidjan, tricycle, voiture, bâchée, multi-arrêts, WhatsApp.
5. Mois 10+ – camions, entreprises, villes de l'intérieur.

Indicateurs hebdo : courses/jour et taux de réachat ; temps avant acceptation (< 2 min) ; taux d'annulation et de litiges ; gains moyens d'un livreur par jour.
