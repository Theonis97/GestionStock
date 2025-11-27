# 📋 Types d'Utilisateurs - Intech Stock

Ce document présente les différents types d'utilisateurs de l'application Intech Stock, leurs rôles, permissions et responsabilités.

---

## 👥 Vue d'Ensemble des Rôles

L'application Intech Stock définit **5 rôles principaux** d'utilisateurs :

1. **ADMIN** - Administrateur
2. **GESTIONNAIRE_STOCK** - Gestionnaire de Stock
3. **GESTIONNAIRE_BOUTIQUE** - Gestionnaire de Boutique
4. **LIVREUR** - Livreur
5. **CAISSIERE_BOUTIQUE** - Caissière Boutique

> **Note** : Le rôle `CAISSIERE_CENTRALE` est mentionné dans certains fichiers mais n'est pas encore complètement implémenté dans l'enum `UserRole`.

---

## 🔐 Détails des Rôles

### 1. ADMIN - Administrateur

**Description** : Super utilisateur avec accès complet à toutes les fonctionnalités de l'application.

#### Permissions
- ✅ **Gestion des utilisateurs** : Créer, modifier, supprimer tous les types d'utilisateurs
- ✅ **Gestion des boutiques** : Créer, modifier, supprimer toutes les boutiques
- ✅ **Gestion du stock** : Accès complet au stock central (warehouse)
- ✅ **Gestion des commandes** : Voir et gérer toutes les commandes de toutes les boutiques
- ✅ **Gestion des livreurs** : Voir tous les livreurs, leurs statistiques et clôturer leurs journées
- ✅ **Zones de livraison** : Créer, modifier, supprimer et attribuer des zones
- ✅ **Configuration WhatsApp** : Accès complet à la configuration WhatsApp
- ✅ **Caissière** : Accès à toutes les fonctionnalités de caisse pour toutes les boutiques
- ✅ **Rapports** : Accès à tous les rapports et statistiques

#### Pages Accessibles
- `/users` - Liste des utilisateurs
- `/users/new` - Créer un nouvel utilisateur
- `/boutiques` - Gestion des boutiques
- `/warehouse` - Gestion du stock central
- `/deliveries` - Toutes les commandes
- `/delivery-persons` - Tous les livreurs
- `/delivery-zones` - Zones de livraison
- `/whatsapp` - Configuration WhatsApp
- `/whatsapp-orders` - Commandes WhatsApp
- `/cashier/*` - Toutes les fonctionnalités de caisse

#### Champs Spécifiques
- Aucun champ spécifique requis

---

### 2. GESTIONNAIRE_STOCK - Gestionnaire de Stock

**Description** : Responsable de la gestion du stock central (warehouse) et de l'approvisionnement des boutiques.

#### Permissions
- ✅ **Gestion du stock central** : Gérer les produits du warehouse
- ✅ **Assignation de stock** : Assigner du stock aux boutiques
- ✅ **Réapprovisionnement** : Traiter les demandes de réapprovisionnement des livreurs
- ✅ **Création d'utilisateurs** : Créer uniquement des `GESTIONNAIRE_BOUTIQUE` et `LIVREUR`
- ✅ **Gestion des commandes** : Voir toutes les commandes
- ✅ **Zones de livraison** : Créer et gérer les zones (notamment pour Intech Gabon)
- ✅ **Configuration WhatsApp** : Accès à la configuration WhatsApp
- ✅ **Commandes WhatsApp** : Voir et traiter les commandes WhatsApp

#### Restrictions
- ❌ Ne peut pas créer d'ADMIN
- ❌ Ne peut pas créer de CAISSIERE_BOUTIQUE
- ❌ Accès limité aux données des boutiques (vue globale uniquement)

#### Pages Accessibles
- `/warehouse` - Gestion du stock central
- `/deliveries` - Toutes les commandes
- `/delivery-persons` - Livreurs
- `/delivery-zones` - Zones de livraison
- `/whatsapp` - Configuration WhatsApp
- `/whatsapp-orders` - Commandes WhatsApp
- `/users/new` - Créer des gestionnaires de boutique et livreurs

---

### 3. GESTIONNAIRE_BOUTIQUE - Gestionnaire de Boutique

**Description** : Responsable de la gestion d'une boutique spécifique, de son stock et de ses livreurs.

#### Permissions
- ✅ **Gestion du stock boutique** : Gérer le stock de sa boutique
- ✅ **Demande de stock** : Demander du stock au warehouse
- ✅ **Gestion des livreurs** : Voir et gérer les livreurs de sa boutique
- ✅ **Réapprovisionnement livreurs** : Réapprovisionner les livreurs de sa boutique
- ✅ **Création de livreurs** : Créer des livreurs pour sa boutique
- ✅ **Gestion des commandes** : Voir les commandes de sa boutique
- ✅ **Zones de livraison** : Créer et gérer les zones pour sa boutique (notamment Intech Gabon)
- ✅ **Commandes WhatsApp** : Voir les commandes WhatsApp de sa boutique

#### Restrictions
- ❌ Ne peut pas créer d'utilisateurs
- ❌ Accès limité aux données de sa boutique uniquement
- ❌ Ne peut pas accéder au stock central directement

#### Champs Spécifiques
- `boutiqueId` : Obligatoire - ID de la boutique assignée

#### Pages Accessibles
- `/boutique/*` - Pages spécifiques à la boutique
- `/boutique/delivery-persons` - Mes livreurs
- `/boutique/replenish-delivery` - Réapprovisionner livreur
- `/boutique/create-delivery` - Créer livreur
- `/boutique/request-stock` - Demander stock
- `/deliveries` - Commandes de ma boutique
- `/delivery-zones` - Zones de ma boutique
- `/whatsapp-orders` - Commandes WhatsApp de ma boutique

---

### 4. LIVREUR - Livreur

**Description** : Responsable de la livraison des commandes aux clients.

#### Permissions
- ✅ **Voir ses commandes** : Voir les commandes qui lui sont assignées
- ✅ **Mettre à jour le statut** : Mettre à jour le statut des livraisons
- ✅ **Demander réapprovisionnement** : Demander du stock au warehouse
- ✅ **Retours produits** : Gérer les retours de produits
- ✅ **Voir ses statistiques** : Voir ses propres statistiques de livraison

#### Restrictions
- ❌ Ne peut pas créer d'utilisateurs
- ❌ Ne peut pas modifier les commandes
- ❌ Accès limité à ses propres données uniquement
- ❌ Ne peut pas accéder aux stocks

#### Champs Spécifiques
- `boutiqueId` : Optionnel - Boutique assignée
- `deliveryZoneIds` : Optionnel - Zones de livraison assignées
- `currentBalance` : Solde actuel (gains non encaissés)
- `licenseNumber` : Optionnel - Numéro de permis
- `vehiclePlate` : Optionnel - Plaque d'immatriculation
- `vehicleType` : Optionnel - Type de véhicule

#### Pages Accessibles
- `/deliveries` - Mes commandes assignées
- `/delivery-persons/returns` - Retours produits
- `/` - Tableau de bord avec ses statistiques

---

### 5. CAISSIERE_BOUTIQUE - Caissière Boutique

**Description** : Responsable de la gestion de la caisse et de la validation des livraisons pour une boutique.

#### Permissions
- ✅ **Gestion des paiements** : Enregistrer et voir les paiements de sa boutique
- ✅ **Sessions de caisse** : Ouvrir et fermer des sessions de caisse
- ✅ **Validation des livraisons** : Valider les livraisons de sa boutique
- ✅ **Clôture des journées livreurs** : Clôturer les journées des livreurs de sa boutique (après 20h30)
- ✅ **Statistiques** : Voir les statistiques des livreurs de sa boutique
- ✅ **Voir les commandes** : Voir les commandes de sa boutique

#### Restrictions
- ❌ Ne peut pas créer d'utilisateurs
- ❌ Ne peut pas modifier les commandes
- ❌ Accès limité aux données de sa boutique uniquement
- ❌ Ne peut pas accéder aux stocks
- ❌ Ne peut pas voir les données d'autres boutiques

#### Champs Spécifiques
- `boutiqueId` : Obligatoire - ID de la boutique assignée

#### Pages Accessibles
- `/cashier/my-payments` - Mes paiements
- `/cashier/my-sessions` - Mes sessions de caisse
- `/cashier/validate-deliveries` - Valider livraisons
- `/` - Dashboard avec statistiques des livreurs
- `/deliveries` - Commandes de ma boutique

---

## 🔄 Hiérarchie des Permissions

```
ADMIN
  └── Accès complet à tout
  
GESTIONNAIRE_STOCK
  └── Stock central + Création (GESTIONNAIRE_BOUTIQUE, LIVREUR)
  
GESTIONNAIRE_BOUTIQUE
  └── Sa boutique + Création (LIVREUR uniquement pour sa boutique)
  
LIVREUR
  └── Ses livraisons uniquement
  
CAISSIERE_BOUTIQUE
  └── Caisse de sa boutique uniquement
```

---

## 📊 Tableau Comparatif des Permissions

| Fonctionnalité | ADMIN | GESTIONNAIRE_STOCK | GESTIONNAIRE_BOUTIQUE | LIVREUR | CAISSIERE_BOUTIQUE |
|----------------|-------|-------------------|----------------------|---------|-------------------|
| **Créer utilisateurs** | ✅ Tous | ✅ GESTIONNAIRE_BOUTIQUE, LIVREUR | ❌ | ❌ | ❌ |
| **Gérer stock central** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Gérer stock boutique** | ✅ Toutes | ❌ | ✅ Sa boutique | ❌ | ❌ |
| **Assigner stock** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Demander stock** | ✅ | ❌ | ✅ | ✅ | ❌ |
| **Voir toutes les commandes** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Voir commandes boutique** | ✅ | ✅ | ✅ Sa boutique | ❌ | ✅ Sa boutique |
| **Gérer ses livraisons** | ✅ | ✅ | ❌ | ✅ | ❌ |
| **Créer livreurs** | ✅ | ✅ | ✅ Sa boutique | ❌ | ❌ |
| **Réapprovisionner livreurs** | ✅ | ✅ | ✅ Sa boutique | ❌ | ❌ |
| **Zones de livraison** | ✅ Toutes | ✅ | ✅ Sa boutique | ❌ | ❌ |
| **Configuration WhatsApp** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Commandes WhatsApp** | ✅ Toutes | ✅ Toutes | ✅ Sa boutique | ❌ | ❌ |
| **Gérer paiements** | ✅ Toutes | ❌ | ❌ | ❌ | ✅ Sa boutique |
| **Sessions de caisse** | ✅ Toutes | ❌ | ❌ | ❌ | ✅ Sa boutique |
| **Valider livraisons** | ✅ Toutes | ❌ | ❌ | ❌ | ✅ Sa boutique |
| **Clôturer journées livreurs** | ✅ Toutes | ❌ | ❌ | ❌ | ✅ Sa boutique |

---

## 🎯 Cas d'Usage par Rôle

### ADMIN
- Configuration initiale de l'application
- Gestion globale de tous les utilisateurs et boutiques
- Supervision de toutes les opérations
- Génération de rapports globaux

### GESTIONNAIRE_STOCK
- Approvisionnement du stock central
- Réception et traitement des demandes de stock
- Assignation de stock aux boutiques
- Gestion des zones de livraison (notamment Intech Gabon)
- Configuration et suivi des commandes WhatsApp

### GESTIONNAIRE_BOUTIQUE
- Gestion quotidienne du stock de sa boutique
- Demande de réapprovisionnement au warehouse
- Gestion des livreurs de sa boutique
- Suivi des commandes de sa boutique
- Création et gestion des zones de livraison pour sa boutique

### LIVREUR
- Consultation des commandes assignées
- Mise à jour du statut des livraisons
- Demande de réapprovisionnement de stock
- Gestion des retours de produits
- Suivi de ses propres statistiques

### CAISSIERE_BOUTIQUE
- Ouverture et fermeture de sessions de caisse
- Enregistrement des paiements
- Validation des livraisons
- Clôture des journées des livreurs (après 20h30)
- Consultation des statistiques de sa boutique

---

## 🔒 Sécurité et Contrôle d'Accès

### Vérifications d'Authentification
- Tous les utilisateurs doivent être authentifiés pour accéder à l'application
- Les tokens JWT sont utilisés pour l'authentification
- Les utilisateurs inactifs (`isActive: false`) ne peuvent pas se connecter

### Filtrage par Boutique
- Les utilisateurs avec `boutiqueId` ne voient que les données de leur boutique
- Les ADMIN et GESTIONNAIRE_STOCK voient toutes les données
- Les vérifications sont effectuées au niveau des API routes

### Restrictions Temporelles
- La clôture des journées des livreurs par les caissières est possible uniquement après 20h30

---

## 📝 Notes Techniques

### Enum UserRole
```typescript
export enum UserRole {
  ADMIN = 'ADMIN',
  GESTIONNAIRE_STOCK = 'GESTIONNAIRE_STOCK',
  LIVREUR = 'LIVREUR',
  GESTIONNAIRE_BOUTIQUE = 'GESTIONNAIRE_BOUTIQUE',
  CAISSIERE_BOUTIQUE = 'CAISSIERE_BOUTIQUE'
}
```

### Interface User
```typescript
export interface User {
  _id: ObjectId;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  boutiqueId?: ObjectId;
  deliveryZoneIds?: ObjectId[];
  currentBalance?: number;
  createdAt: Date;
  updatedAt: Date;
  licenseNumber?: string;
  vehiclePlate?: string;
  vehicleType?: string;
}
```

---

## 🚀 Évolutions Futures

### CAISSIERE_CENTRALE
Le rôle `CAISSIERE_CENTRALE` est mentionné dans certains fichiers mais n'est pas encore implémenté. Ce rôle permettrait :
- Accès à toutes les boutiques
- Vue centralisée de toutes les caisses
- Gestion globale des paiements et validations

---

## 📞 Support

Pour toute question concernant les rôles et permissions, consultez :
- `lib/models.ts` - Définitions des modèles et enums
- `lib/auth.ts` - Fonctions d'authentification
- `app/api/users/route.ts` - Logique de création d'utilisateurs
- `app/components/Sidebar.tsx` - Navigation par rôle

---

**Dernière mise à jour** : 2025-01-27

