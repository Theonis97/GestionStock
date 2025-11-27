# 🎨 Maquettes Interface Utilisateur - Intech Stock

## 📋 Table des Matières

1. [Page de Connexion](#page-de-connexion)
2. [Dashboard Administrateur](#dashboard-administrateur)
3. [Dashboard Gestionnaire Stock](#dashboard-gestionnaire-stock)
4. [Dashboard Gestionnaire Boutique](#dashboard-gestionnaire-boutique)
5. [Dashboard Livreur](#dashboard-livreur)
6. [Dashboard Caissière](#dashboard-caissière)
7. [Gestion des Commandes](#gestion-des-commandes)
8. [Gestion du Stock](#gestion-du-stock)
9. [Carte des Zones](#carte-des-zones)
10. [Commandes WhatsApp](#commandes-whatsapp)

---

## 🔐 Page de Connexion

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                    🏪 INTECH STOCK                          │
│              Système de Gestion de Stock                   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │                                                     │  │
│  │  Email                                              │  │
│  │  ┌─────────────────────────────────────────────┐   │  │
│  │  │ user@example.com                            │   │  │
│  │  └─────────────────────────────────────────────┘   │  │
│  │                                                     │  │
│  │  Mot de passe                                       │  │
│  │  ┌─────────────────────────────────────────────┐   │  │
│  │  │ ••••••••••                                  │   │  │
│  │  └─────────────────────────────────────────────┘   │  │
│  │                                                     │  │
│  │  [ ] Se souvenir de moi                           │  │
│  │                                                     │  │
│  │  ┌─────────────────────────────────────────────┐  │  │
│  │  │         Se connecter                        │  │  │
│  │  └─────────────────────────────────────────────┘  │  │
│  │                                                     │  │
│  │  Mot de passe oublié ?                            │  │
│  │                                                     │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**Éléments UI:**
- Logo/En-tête centré
- Formulaire de connexion avec validation
- Champ email avec validation
- Champ mot de passe avec icône œil pour afficher/masquer
- Case à cocher "Se souvenir de moi"
- Bouton de connexion avec état de chargement
- Lien "Mot de passe oublié" (optionnel)

---

## 👑 Dashboard Administrateur

```
┌─────────────────────────────────────────────────────────────────────────┐
│ 🏪 Intech Stock                    👤 Admin User    🔔 (3)    🚪 Logout│
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  📊 Vue d'Ensemble                                                      │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐│
│  │ 📦 Produits  │ │ 🛒 Commandes │ │ 💰 Ventes     │ │ 👥 Utilisateurs││
│  │              │ │              │ │              │ │              ││
│  │   1,234      │ │     567      │ │ 12,450,000  │ │      45      ││
│  │              │ │              │ │   FCFA       │ │              ││
│  │  +12% ce mois│ │  +8% ce mois │ │  +15% ce mois│ │  +3 ce mois  ││
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘│
│                                                                         │
│  📈 Statistiques Récentes                                               │
│  ┌───────────────────────────────────────────────────────────────────┐ │
│  │ 📊 Graphique des Ventes (7 derniers jours)                      │ │
│  │                                                                   │ │
│  │    │                                                             │ │
│  │ 50k│         ╭───╮                                               │ │
│  │    │      ╭───╯   ╰───╮                                          │ │
│  │ 40k│   ╭───╯           ╰───╮                                     │ │
│  │    │ ╭─╯                   ╰─╮                                   │ │
│  │ 30k│─╯                       ╰─                                   │ │
│  │    │                                                             │ │
│  │ 20k│                                                             │ │
│  │    └───────────────────────────────────────────────────────────  │ │
│  │     Lun  Mar  Mer  Jeu  Ven  Sam  Dim                            │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  🚨 Alertes                                                            │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ ⚠️  12 produits en stock faible                                   ││
│  │ 📦  3 demandes de réapprovisionnement en attente                  ││
│  │ 🛒  5 commandes non assignées                                     ││
│  │ 💰  2 sessions de caisse ouvertes                                  ││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
│  📋 Commandes Récentes                                                 │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ #CMD-001 │ Jean Dupont │ 25,000 FCFA │ ✅ Livrée │ Il y a 2h     ││
│  │ #CMD-002 │ Marie Martin│ 15,000 FCFA │ 🚚 En transit │ Il y a 1h ││
│  │ #CMD-003 │ Paul Durand │ 30,000 FCFA │ ⏳ En attente │ Il y a 30min││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

**Composants:**
- Navbar avec notifications et profil utilisateur
- 4 cartes de statistiques principales
- Graphique des ventes (Chart.js/Recharts)
- Section alertes avec badges de notification
- Tableau des commandes récentes avec filtres

---

## 📦 Dashboard Gestionnaire Stock

```
┌─────────────────────────────────────────────────────────────────────────┐
│ 🏪 Intech Stock          👤 Stock Manager    🔔 (5)    🚪 Logout      │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  📊 Stock Central                                                       │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐│
│  │ 📦 Produits  │ │ ⚠️ Stock Faible│ │ 📤 Assignations│ │ 🔄 Demandes ││
│  │              │ │              │ │              │ │              ││
│  │     450      │ │      23       │ │     12      │ │      8      ││
│  │              │ │              │ │              │ │              ││
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘│
│                                                                         │
│  🔍 Recherche Produit                                                   │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ 🔍 [Rechercher un produit...]                    [+ Nouveau Produit]││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
│  📋 Produits en Stock Faible                                           │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ Produit          │ Stock │ Min │ Max │ Unité │ Action              ││
│  ├───────────────────────────────────────────────────────────────────┤│
│  │ Coca Cola        │   5   │ 20  │ 100 │  Bte  │ [Réapprovisionner] ││
│  │ Fanta Orange     │  12   │ 15  │ 80  │  Bte  │ [Réapprovisionner] ││
│  │ Eau Minérale     │   8   │ 10  │ 50  │  Bte  │ [Réapprovisionner] ││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
│  📤 Assignations Récentes                                               │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ Produit          │ Boutique      │ Qté │ Statut │ Date            ││
│  ├───────────────────────────────────────────────────────────────────┤│
│  │ Coca Cola        │ Boutique A    │ 50  │ ✅ OK  │ Il y a 2h      ││
│  │ Pain             │ Boutique B    │ 30  │ ⏳ En attente │ Il y a 1h││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

**Fonctionnalités:**
- Vue d'ensemble du stock central
- Recherche et filtres de produits
- Liste des produits en stock faible avec actions
- Gestion des assignations aux boutiques
- Traitement des demandes de réapprovisionnement

---

## 🏪 Dashboard Gestionnaire Boutique

```
┌─────────────────────────────────────────────────────────────────────────┐
│ 🏪 Intech Stock      👤 Boutique Manager    🔔 (2)    🚪 Logout        │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  📊 Ma Boutique - Boutique Centrale                                     │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐│
│  │ 📦 Stock     │ │ 🛒 Commandes │ │ 🚚 Livreurs   │ │ 💰 Ventes    ││
│  │              │ │              │ │              │ │              ││
│  │     234      │ │     45       │ │      5       │ │ 2,450,000    ││
│  │  produits    │ │  aujourd'hui │ │  actifs      │ │   FCFA       ││
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘│
│                                                                         │
│  🚚 Mes Livreurs                                                        │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ Nom          │ Zone        │ Commandes │ Statut │ Actions          ││
│  ├───────────────────────────────────────────────────────────────────┤│
│  │ Jean Dupont  │ Centre-ville│    5      │ ✅ Actif│ [Réapprovisionner]││
│  │ Marie Martin │ Owendo      │    3      │ ✅ Actif│ [Réapprovisionner]││
│  │ Paul Durand │ Akanda      │    2      │ ⏸️ Pause│ [Voir Stock]     ││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
│  📦 Stock Boutique                                                     │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ Produit          │ Stock │ Réservé │ Disponible │ Action          ││
│  ├───────────────────────────────────────────────────────────────────┤│
│  │ Coca Cola        │  50   │   10    │     40     │ [Demander Stock]││
│  │ Fanta Orange     │  30   │    5    │     25    │ [Demander Stock]││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
│  🛒 Commandes Récentes                                                 │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ #CMD │ Client      │ Montant │ Statut │ Livreur │ Actions        ││
│  ├───────────────────────────────────────────────────────────────────┤│
│  │ #001 │ Jean Client │ 25,000  │ 🚚 Transit│ Jean D. │ [Suivre]     ││
│  │ #002 │ Marie Client│ 15,000  │ ⏳ Attente│ -       │ [Assigner]    ││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

**Fonctionnalités:**
- Vue d'ensemble de la boutique
- Gestion des livreurs assignés
- Suivi du stock de la boutique
- Demandes de réapprovisionnement au warehouse
- Gestion des commandes de la boutique

---

## 🚚 Dashboard Livreur

```
┌─────────────────────────────────────────────────────────────────────────┐
│ 🏪 Intech Stock              👤 Jean Dupont    🔔 (1)    🚪 Logout     │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  📊 Mes Statistiques                                                    │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐│
│  │ 🛒 Commandes │ │ ✅ Livrées   │ │ 💰 Gains      │ │ 📦 Stock      ││
│  │              │ │              │ │              │ │              ││
│  │     12       │ │     10       │ │ 125,000      │ │     45      ││
│  │  aujourd'hui │ │  aujourd'hui │ │   FCFA       │ │  produits   ││
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘│
│                                                                         │
│  🛒 Mes Commandes                                                      │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ #CMD │ Client      │ Adresse          │ Statut │ Actions          ││
│  ├───────────────────────────────────────────────────────────────────┤│
│  │ #001 │ Jean Client │ 123 Rue de la...│ 🚚 Transit│ [Mettre à jour]││
│  │ #002 │ Marie Client│ 456 Av. Libre...│ ⏳ Prête │ [Prendre]       ││
│  │ #003 │ Paul Client │ 789 Bd. Nation..│ 📦 Préparée│ [Voir détails]││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
│  📦 Mon Stock                                                          │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ Produit          │ Stock │ Action                                  ││
│  ├───────────────────────────────────────────────────────────────────┤│
│  │ Coca Cola        │  20   │ [Demander réapprovisionnement]          ││
│  │ Fanta Orange     │  15   │ [Demander réapprovisionnement]          ││
│  │ Eau Minérale     │  10   │ [Demander réapprovisionnement]          ││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
│  🔄 Retours Produits                                                   │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ Produit          │ Qté │ État │ Raison │ [Retourner]              ││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

**Fonctionnalités:**
- Vue des commandes assignées avec statuts
- Mise à jour du statut de livraison
- Gestion du stock personnel
- Demandes de réapprovisionnement
- Gestion des retours produits

---

## 💰 Dashboard Caissière

```
┌─────────────────────────────────────────────────────────────────────────┐
│ 🏪 Intech Stock            👤 Marie Caissière    🔔 (0)    🚪 Logout   │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  💰 Mes Fonctions                                                       │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐                  │
│  │ 💵 Paiements │ │ ✅ Livraisons│ │ 🕐 Sessions   │                  │
│  │              │ │              │ │              │                  │
│  │   Voir et    │ │   Valider    │ │   Gérer      │                  │
│  │  enregistrer │ │  livraisons  │ │  sessions    │                  │
│  │              │ │              │ │              │                  │
│  │   [Accéder]  │ │   [Accéder]  │ │   [Accéder]  │                  │
│  └──────────────┘ └──────────────┘ └──────────────┘                  │
│                                                                         │
│  📊 Statistiques Livreurs (Aujourd'hui)                                │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ Livreur       │ Commandes │ Montant    │ Encaissé │ Solde │ Action││
│  ├───────────────────────────────────────────────────────────────────┤│
│  │ Jean Dupont   │    12     │ 250,000    │ 200,000  │ 50,000│ [Clôturer]││
│  │ Marie Martin  │     8     │ 150,000    │ 150,000  │  0    │ [Clôturer]││
│  │ Paul Durand   │    10     │ 180,000    │ 120,000  │ 60,000│ [Clôturer]││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
│  ✅ Livraisons à Valider                                               │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ #CMD │ Client      │ Livreur   │ Montant │ Statut │ [Valider]     ││
│  ├───────────────────────────────────────────────────────────────────┤│
│  │ #001 │ Jean Client │ Jean D.   │ 25,000  │ ✅ Livrée│ [Valider]   ││
│  │ #002 │ Marie Client│ Marie M.  │ 15,000  │ ✅ Livrée│ [Valider]   ││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
│  💵 Paiements Récents                                                  │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ Date     │ Client      │ Montant │ Méthode │ [Voir détails]       ││
│  ├───────────────────────────────────────────────────────────────────┤│
│  │ 14:30    │ Jean Client │ 25,000  │ 💵 Cash │ [Voir]               ││
│  │ 14:15    │ Marie Client│ 15,000  │ 💳 Card │ [Voir]               ││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

**Fonctionnalités:**
- 3 cartes d'accès rapide aux fonctions principales
- Statistiques des livreurs avec possibilité de clôture
- Validation des livraisons
- Enregistrement des paiements
- Gestion des sessions de caisse

---

## 🛒 Gestion des Commandes

```
┌─────────────────────────────────────────────────────────────────────────┐
│ 🛒 Gestion des Commandes                                    [+ Nouvelle] │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  🔍 Filtres                                                             │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ Statut: [Tous ▼] │ Boutique: [Toutes ▼] │ Source: [Toutes ▼]     ││
│  │ Date: [📅 Aujourd'hui ▼] │ Recherche: [🔍 #CMD-001...]           ││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
│  📋 Liste des Commandes                                                │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ ☑ │ #CMD │ Client │ Boutique │ Montant │ Statut │ Date │ Actions││
│  ├───────────────────────────────────────────────────────────────────┤│
│  │ ☐ │ #001 │ Jean D.│ Boutique A│ 25,000 │ 🚚 Transit│ 14:30│ [Voir]││
│  │ ☐ │ #002 │ Marie M│ Boutique B│ 15,000 │ ⏳ Attente│ 14:15│ [Voir]││
│  │ ☐ │ #003 │ Paul D.│ Boutique A│ 30,000 │ ✅ Livrée │ 13:45│ [Voir]││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
│  📄 Détails Commande #CMD-001                                          │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ Client: Jean Dupont                                                ││
│  │ Téléphone: +237 690 123 456                                        ││
│  │ Adresse: 123 Rue de la Paix, Libreville                           ││
│  │                                                                     ││
│  │ Articles:                                                           ││
│  │   • Coca Cola x2 - 10,000 FCFA                                    ││
│  │   • Fanta Orange x1 - 5,000 FCFA                                   ││
│  │                                                                     ││
│  │ Total: 25,000 FCFA                                                 ││
│  │                                                                     ││
│  │ Statut: 🚚 En transit                                              ││
│  │ Livreur: Jean Dupont                                               ││
│  │                                                                     ││
│  │ [Assigner Livreur] [Mettre à jour] [Annuler]                       ││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

**Fonctionnalités:**
- Filtres avancés (statut, boutique, source, date)
- Recherche par numéro de commande
- Tableau avec tri et pagination
- Vue détaillée d'une commande
- Actions: assigner livreur, mettre à jour statut, annuler

---

## 📦 Gestion du Stock

```
┌─────────────────────────────────────────────────────────────────────────┐
│ 📦 Gestion du Stock Warehouse                           [+ Nouveau Produit]│
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  🔍 Recherche                                                           │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ [🔍 Rechercher un produit...] │ Catégorie: [Toutes ▼] │ Stock: [Tous ▼]││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
│  📊 Vue d'Ensemble                                                     │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐│
│  │ 📦 Total     │ │ ✅ En Stock  │ │ ⚠️ Stock Faible│ │ ❌ Rupture   ││
│  │              │ │              │ │              │ │              ││
│  │     450      │ │     380      │ │      45      │ │      25      ││
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘│
│                                                                         │
│  📋 Liste des Produits                                                 │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ Image │ Produit │ Catégorie │ Stock │ Min │ Max │ Prix │ Actions ││
│  ├───────────────────────────────────────────────────────────────────┤│
│  │ [🖼️] │ Coca Cola│ Boissons  │  50   │ 20  │ 100 │ 500  │ [Modifier]││
│  │ [🖼️] │ Fanta   │ Boissons  │  12   │ 15  │ 80  │ 500  │ [Modifier]││
│  │ [🖼️] │ Pain    │ Alimentaire│  8   │ 10  │ 50  │ 200  │ [Modifier]││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
│  📤 Assigner Stock à Boutique                                          │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ Produit: Coca Cola                                                  ││
│  │ Boutique: [Boutique A ▼]                                           ││
│  │ Quantité: [50]                                                     ││
│  │ Notes: [Réapprovisionnement mensuel...]                             ││
│  │                                                                     ││
│  │ [Annuler] [Assigner]                                               ││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

**Fonctionnalités:**
- Recherche et filtres de produits
- Vue d'ensemble avec statistiques
- Liste des produits avec images
- Assignation de stock aux boutiques
- Gestion des seuils de stock

---

## 🗺️ Carte des Zones

```
┌─────────────────────────────────────────────────────────────────────────┐
│ 🗺️ Zones de Livraison & Carte                              [+ Nouvelle Zone]│
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  📍 Vue Carte                                                           │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │                                                                    ││
│  │                    🗺️ Carte Interactive                           ││
│  │                                                                    ││
│  │    ┌─────────┐                                                     ││
│  │    │ Zone A │  🏪 Boutique                                        ││
│  │    │ (Rouge)│  📍 Commande                                        ││
│  │    └─────────┘  🚚 Livreur                                         ││
│  │                                                                    ││
│  │    ┌─────────┐                                                     ││
│  │    │ Zone B │                                                     ││
│  │    │(Bleue) │                                                     ││
│  │    └─────────┘                                                     ││
│  │                                                                    ││
│  │  [Zoom +] [Zoom -] [Centrer] [Plein écran]                        ││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
│  📋 Liste des Zones                                                     │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ Zone │ Boutique │ Livreur │ Commandes │ Frais │ [Actions]        ││
│  ├───────────────────────────────────────────────────────────────────┤│
│  │ Zone A│ Boutique A│ Jean D. │     5     │ 2,000 │ [Modifier]      ││
│  │ Zone B│ Boutique B│ Marie M│     3     │ 1,500 │ [Modifier]      ││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
│  ➕ Créer une Zone                                                      │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ Nom: [Zone Centre-ville]                                          ││
│  │ Boutique: [Boutique A ▼]                                          ││
│  │ Couleur: [🔴 Rouge ▼]                                              ││
│  │ Frais livraison: [2,000] FCFA                                      ││
│  │ Temps estimé: [30] minutes                                        ││
│  │                                                                     ││
│  │ Dessinez la zone sur la carte ou entrez les coordonnées...        ││
│  │                                                                     ││
│  │ [Annuler] [Créer Zone]                                            ││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

**Fonctionnalités:**
- Carte interactive (Leaflet/Google Maps)
- Affichage des zones colorées
- Marqueurs pour boutiques, commandes, livreurs
- Liste des zones avec détails
- Création/modification de zones
- Assignation de livreurs aux zones

---

## 📱 Commandes WhatsApp

```
┌─────────────────────────────────────────────────────────────────────────┐
│ 📱 Commandes WhatsApp                                       [⚙️ Config] │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  🔍 Filtres                                                             │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ Statut: [Toutes ▼] │ Boutique: [Toutes ▼] │ Date: [📅 Aujourd'hui ▼]││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
│  📋 Messages WhatsApp                                                   │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ 📱 │ De │ Groupe │ Message │ Commande │ Statut │ Date │ Actions ││
│  ├───────────────────────────────────────────────────────────────────┤│
│  │ 📱 │ +237│ Groupe A│ "Coca 2..."│ ✅ #001│ Traitée│ 14:30│ [Voir]││
│  │ 📱 │ +237│ Groupe B│ "Fanta 1..."│ ⏳ - │ En attente│ 14:25│ [Traiter]││
│  │ 📱 │ +237│ - │ "Bonjour" │ ❌ - │ Non commande│ 14:20│ [Ignorer]││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
│  📄 Détails Message                                                    │
│  ┌───────────────────────────────────────────────────────────────────┐│
│  │ De: +237 690 123 456                                               ││
│  │ Groupe: Commandes Boutique A                                       ││
│  │ Date: 14:30 - 27/01/2025                                           ││
│  │                                                                     ││
│  │ Message:                                                           ││
│  │ "Bonjour, je voudrais commander:                                   ││
│  │  - Coca Cola x2                                                     ││
│  │  - Fanta Orange x1                                                  ││
│  │  Merci!"                                                            ││
│  │                                                                     ││
│  │ Produits détectés:                                                  ││
│  │   ✅ Coca Cola x2 - 10,000 FCFA                                    ││
│  │   ✅ Fanta Orange x1 - 5,000 FCFA                                  ││
│  │                                                                     ││
│  │ Client: Jean Dupont (+237 690 123 456)                            ││
│  │ Boutique: Boutique A                                                ││
│  │                                                                     ││
│  │ [Créer Commande] [Modifier] [Ignorer]                              ││
│  └───────────────────────────────────────────────────────────────────┘│
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

**Fonctionnalités:**
- Liste des messages WhatsApp reçus
- Détection automatique des commandes
- Parsing des messages
- Création de commandes depuis WhatsApp
- Filtres par statut et boutique

---

## 🎨 Guide de Style

### Couleurs
- **Primaire**: Bleu (#3B82F6)
- **Succès**: Vert (#10B981)
- **Avertissement**: Orange (#F59E0B)
- **Danger**: Rouge (#EF4444)
- **Info**: Bleu clair (#06B6D4)

### Typographie
- **Titres**: Inter Bold, 24px
- **Sous-titres**: Inter SemiBold, 18px
- **Corps**: Inter Regular, 14px
- **Labels**: Inter Medium, 12px

### Composants
- **Boutons**: Border radius 8px, Padding 12px 24px
- **Cartes**: Ombre légère, Border radius 12px
- **Inputs**: Border radius 8px, Padding 12px
- **Tableaux**: Lignes alternées, Hover effect

### Icônes
- Utiliser Lucide React pour les icônes
- Taille standard: 20px
- Couleur: Gris (#6B7280)

---

**Dernière mise à jour** : 2025-01-27

