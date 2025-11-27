# 📊 Fonctionnalités Caissière - Documentation

## 🎯 Vue d'ensemble

Le dashboard caissière permet de suivre les livreurs, gérer les caisses et clôturer les journées à 19h.

---

## 👥 Deux Types de Caissières

### 1. **Caissière Admin (ADMIN)**
- Voit **toutes les boutiques**
- Suit les caisses de toutes les boutiques
- Peut voir tous les livreurs de toutes les boutiques
- Vue consolidée globale

### 2. **Caissière de Boutique (CAISSIERE)**
- Voit **uniquement sa boutique**
- Suit les livreurs de sa boutique
- Clôture les journées de ses livreurs
- Vue spécifique à sa boutique

---

## 🔑 Fonctionnalités Principales

### 1. **Suivi des Livreurs en Temps Réel**

Pour chaque livreur, la caissière voit :
- ✅ Nombre de commandes totales
- ✅ Commandes livrées (complétées)
- ✅ Commandes en cours
- ✅ Ventes totales (montant)
- ✅ Montant encaissé
- ✅ Montant impayé

**API:** `GET /api/caissiere/delivery-persons/stats?date=YYYY-MM-DD`

### 2. **Clôture Journalière à 19h**

À partir de **19h00**, la caissière peut clôturer la journée d'un livreur :

**Processus de clôture :**
1. Sélectionner le livreur
2. Vérifier le résumé de sa journée
3. Saisir le montant en cash collecté
4. Ajouter des notes (optionnel)
5. Valider la clôture

**Ce qui est enregistré :**
- Nombre de commandes livrées
- Montant total des ventes
- Montant encaissé
- Montant impayé
- Cash collecté physiquement
- Différence (cash collecté - montant encaissé)
- Notes
- Date et heure de clôture
- Qui a clôturé (caissière)

**API:** `POST /api/caissiere/delivery-persons/close-day`

### 3. **Vue des Caisses par Boutique (Admin)**

L'admin voit toutes les boutiques avec :
- Nombre de livreurs actifs
- Livreurs clôturés vs non clôturés
- Caisse totale collectée
- Ventes totales
- Différence globale

**API:** `GET /api/caissiere/boutiques/cash?date=YYYY-MM-DD`

### 4. **Statistiques Globales**

En haut du dashboard :
- 👥 Nombre de livreurs actifs
- ✅ Commandes livrées
- 💰 Ventes totales
- ⚠️ Montant impayé

---

## 📱 Interface Utilisateur

### Dashboard Principal

```
┌─────────────────────────────────────────────────────────┐
│  Dashboard Caissière                      Date: [____]  │
├─────────────────────────────────────────────────────────┤
│  [Livreurs actifs] [Livrées] [Ventes] [Impayés]        │
├─────────────────────────────────────────────────────────┤
│  Livreurs de votre boutique                             │
│  ┌───────────────────────────────────────────────────┐  │
│  │ Livreur   │ Commandes │ Ventes │ Actions         │  │
│  ├───────────────────────────────────────────────────┤  │
│  │ Jean D.   │    12     │ 50000  │ [👁️] [🔒]       │  │
│  │ Marie K.  │     8     │ 32000  │ [👁️] [🔒]       │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### Modal de Clôture

```
┌─────────────────────────────────────────────┐
│  Clôturer la journée de Jean Dupont        │
├─────────────────────────────────────────────┤
│  Commandes livrées:        12              │
│  Ventes totales:      50 000 FCFA          │
│  Montant encaissé:    45 000 FCFA          │
│  Impayé:               5 000 FCFA          │
├─────────────────────────────────────────────┤
│  Cash collecté: [____________] FCFA        │
│  Différence: 0 FCFA                        │
├─────────────────────────────────────────────┤
│  Notes: [_____________________________]    │
├─────────────────────────────────────────────┤
│  [Annuler]              [🔒 Clôturer]      │
└─────────────────────────────────────────────┘
```

---

## 🔐 Contrôle d'Accès

### Permissions par Rôle

| Fonctionnalité | ADMIN | CAISSIERE | GESTIONNAIRE_BOUTIQUE | LIVREUR |
|----------------|-------|-----------|----------------------|---------|
| Voir tous les livreurs | ✅ | Boutique uniquement | ❌ | ❌ |
| Voir toutes les boutiques | ✅ | ❌ | ❌ | ❌ |
| Clôturer journée livreur | ✅ | ✅ (sa boutique) | ❌ | ❌ |
| Voir stats ventes | ✅ | ✅ (sa boutique) | ❌ | ❌ |
| Voir caisses boutiques | ✅ | ✅ (sa boutique) | ❌ | ❌ |

---

## 📊 APIs Disponibles

### 1. **Statistiques des Livreurs**

```http
GET /api/caissiere/delivery-persons/stats?date=2024-10-30
```

**Réponse:**
```json
{
  "date": "2024-10-30",
  "globalStats": {
    "totalDeliveryPersons": 5,
    "totalOrders": 45,
    "completedOrders": 38,
    "pendingOrders": 7,
    "totalAmount": 180000,
    "paidAmount": 165000,
    "unpaidAmount": 15000
  },
  "deliveryPersonsStats": [
    {
      "deliveryPerson": {
        "_id": "...",
        "firstName": "Jean",
        "lastName": "Dupont",
        "phone": "+237690123456"
      },
      "totalOrders": 12,
      "completedOrders": 10,
      "totalAmount": 50000,
      "paidAmount": 45000,
      "unpaidAmount": 5000
    }
  ]
}
```

### 2. **Clôturer une Journée**

```http
POST /api/caissiere/delivery-persons/close-day
Content-Type: application/json

{
  "deliveryPersonId": "674d6e2a9f...",
  "date": "2024-10-30",
  "cashCollected": 45000,
  "notes": "Tout est en ordre"
}
```

**Réponse:**
```json
{
  "message": "Journée clôturée avec succès",
  "closure": {
    "_id": "...",
    "totalOrders": 12,
    "completedOrders": 10,
    "totalAmount": 50000,
    "paidAmount": 45000,
    "cashCollected": 45000,
    "difference": 0,
    "closedAt": "2024-10-30T19:15:00.000Z"
  }
}
```

### 3. **Récupérer les Clôtures**

```http
GET /api/caissiere/delivery-persons/close-day?date=2024-10-30
GET /api/caissiere/delivery-persons/close-day?month=2024-10
GET /api/caissiere/delivery-persons/close-day?deliveryPersonId=674d6e2a9f...
```

### 4. **Voir les Caisses des Boutiques**

```http
GET /api/caissiere/boutiques/cash?date=2024-10-30
```

**Réponse:**
```json
{
  "date": "2024-10-30",
  "globalTotals": {
    "totalBoutiques": 3,
    "totalOrders": 45,
    "totalAmount": 180000,
    "paidAmount": 165000,
    "totalCashCollected": 165000,
    "totalDeliveryPersons": 8,
    "closedDeliveryPersons": 5
  },
  "boutiques": [
    {
      "boutique": {
        "_id": "...",
        "name": "Boutique Centrale",
        "address": "Akwa, Douala"
      },
      "totalOrders": 20,
      "totalAmount": 80000,
      "totalCashCollected": 75000,
      "deliveryPersons": [...],
      "closedDeliveryPersons": 2,
      "totalDeliveryPersons": 3
    }
  ]
}
```

### 5. **Récupérer les Commandes des Livreurs**

```http
GET /api/caissiere/delivery-persons/orders?deliveryPersonId=...&date=2024-10-30
```

---

## 🕐 Règles de Clôture

### Horaires

- ⏰ **Heure de clôture:** À partir de **19h00**
- 🔒 **Avant 19h:** Bouton de clôture désactivé
- ✅ **Après 19h:** Clôture possible

### Contraintes

1. **Une seule clôture par jour et par livreur**
   - Si déjà clôturé, possibilité de mettre à jour

2. **Caissière de boutique**
   - Peut seulement clôturer les livreurs de sa boutique
   
3. **Admin**
   - Peut clôturer n'importe quel livreur

### Données Enregistrées

Chaque clôture crée un enregistrement dans la collection `dailyClosures` :

```javascript
{
  _id: ObjectId,
  deliveryPersonId: ObjectId,
  date: Date,  // 19h00 du jour
  closedBy: ObjectId,  // ID de la caissière
  closedAt: Date,  // Moment exact de la clôture
  totalOrders: Number,
  completedOrders: Number,
  totalAmount: Number,
  paidAmount: Number,
  unpaidAmount: Number,
  cashCollected: Number,
  difference: Number,  // cashCollected - paidAmount
  notes: String,
  orders: [ObjectId],  // Liste des IDs de commandes
  createdAt: Date,
  updatedAt: Date
}
```

---

## 📈 Cas d'Usage

### Cas 1: Clôture Normale (Sans Différence)

```
Ventes encaissées:    45 000 FCFA
Cash collecté:        45 000 FCFA
Différence:                0 FCFA  ✅
```
→ Tout est en ordre

### Cas 2: Surplus de Cash

```
Ventes encaissées:    45 000 FCFA
Cash collecté:        47 000 FCFA
Différence:           +2 000 FCFA  ⚠️
```
→ Surplus à vérifier (peut être normal si pourboires, etc.)

### Cas 3: Manque de Cash

```
Ventes encaissées:    45 000 FCFA
Cash collecté:        43 000 FCFA
Différence:           -2 000 FCFA  ❌
```
→ Manque à investiguer

---

## 🎨 Indicateurs Visuels

### Badges de Statut

- 🔒 **Badge Vert "Clôturé"** - Journée fermée
- ⏱️ **Badge Jaune "En cours"** - Journée ouverte

### Couleurs des Montants

- 🟢 **Vert** - Montants encaissés
- 🟡 **Jaune** - Montants impayés
- 🔴 **Rouge** - Différence négative
- 🟢 **Vert** - Différence positive ou nulle

---

## 💡 Conseils d'Utilisation

### Pour les Caissières de Boutique

1. **Matin:** Vérifier le dashboard, noter les livreurs actifs
2. **Journée:** Suivre les ventes en temps réel
3. **19h:** Clôturer les journées des livreurs
4. **Contrôle:** Vérifier les différences de caisse

### Pour les Admins

1. **Vue globale:** Suivre toutes les boutiques
2. **Comparaison:** Comparer les performances entre boutiques
3. **Alertes:** Repérer les différences de caisse importantes
4. **Rapports:** Exporter les données pour analyse

---

## 📊 Rapports et Exports

### Données Exportables

- Liste des clôtures par période
- Ventes par livreur
- Ventes par boutique
- Différences de caisse

### Formats Disponibles

- 📄 PDF (impression)
- 📊 Excel (analyse)
- 📋 CSV (import/export)

---

## 🔧 Configuration

### Base de Données

Collection créée automatiquement : `dailyClosures`

### Indexes Recommandés

```javascript
// MongoDB indexes
db.dailyClosures.createIndex({ deliveryPersonId: 1, date: 1 }, { unique: true })
db.dailyClosures.createIndex({ date: 1 })
db.dailyClosures.createIndex({ closedBy: 1 })
```

---

## ✅ Checklist de Clôture Quotidienne

- [ ] Vérifier que tous les livreurs actifs sont présents
- [ ] Compter le cash de chaque livreur
- [ ] Saisir le montant exact collecté
- [ ] Vérifier les différences
- [ ] Ajouter des notes si nécessaire
- [ ] Valider la clôture
- [ ] Imprimer le récapitulatif (optionnel)

---

**Version:** 1.0.0  
**Date:** 30 Octobre 2024  
**Équipe:** Intech-Stock

