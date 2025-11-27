# 📋 Logique Originale - Système Caissière

## 🎯 Vue d'Ensemble

La logique originale était **simple et directe** : filtrer les commandes par date de création (`createdAt`) uniquement, puis les grouper par livreur.

---

## 📊 Logique de Filtrage Originale

### **1. Filtrage par Date**

```typescript
// LOGIQUE ORIGINALE - Simple et efficace
const startDate = new Date(date)
startDate.setHours(0, 0, 0, 0)
const endDate = new Date(date)
endDate.setHours(23, 59, 59, 999)

const orders = await mongoClient.orders.find({
  boutiqueId: boutiqueId,
  createdAt: { $gte: startDate, $lte: endDate }  // ✅ UNIQUEMENT createdAt
}).toArray()
```

**Principe** : 
- On récupère toutes les commandes **créées** le jour sélectionné
- Pas de filtre complexe sur `deliveredAt` ou `paidAt`
- Simple et efficace

---

### **2. Filtrage par Boutique**

```typescript
// Pour une caissière de boutique
if (user.role === 'CAISSIERE_BOUTIQUE' && user.boutiqueId) {
  const boutiqueIdObjectId = new ObjectId(user.boutiqueId)
  
  // Filtrer par boutique de la commande
  baseFilter.boutiqueId = boutiqueIdObjectId
}
```

**Principe** :
- Les commandes doivent avoir le même `boutiqueId` que la caissière
- Garantit l'isolation des données entre boutiques

---

### **3. Filtrage par Livreurs de la Boutique**

```typescript
// Récupérer les livreurs de cette boutique
const deliveryPersonsInBoutique = await mongoClient.users.find({
  role: 'LIVREUR',
  boutiqueId: boutiqueIdObjectId,
  isActive: { $ne: false }
}).toArray()

const deliveryPersonIds = deliveryPersonsInBoutique.map(dp => dp._id)

// Filtrer les commandes par assignedToId des livreurs
baseFilter.assignedToId = { $in: deliveryPersonIds }
```

**Principe** :
- On récupère d'abord tous les livreurs actifs de la boutique
- Ensuite, on filtre les commandes pour ne garder que celles assignées à ces livreurs
- Double sécurité : par boutique ET par livreur

---

## 🔍 Exemple Concret : `/api/caissiere/boutiques/cash/route.ts`

Ce fichier conserve encore la logique originale. Voici comment il fonctionne :

```typescript
// 1. Récupérer les commandes de la boutique créées ce jour
const orders = await mongoClient.orders.find({
  boutiqueId: boutiqueId,
  createdAt: { $gte: startDate, $lte: endDate }  // ✅ createdAt uniquement
}).toArray()

// 2. Récupérer les livreurs de la boutique
const deliveryPersons = await mongoClient.users.find({
  role: 'LIVREUR',
  boutiqueId: boutiqueId
}).toArray()

// 3. Pour chaque livreur, filtrer ses commandes en JavaScript
const dpOrders = orders.filter(o => {
  if (!o.assignedToId) return false
  const assignedId = typeof o.assignedToId === 'string' 
    ? new ObjectId(o.assignedToId) 
    : o.assignedToId
  return assignedId.toString() === dpId.toString()
})
```

---

## ✅ Avantages de la Logique Originale

### **1. Simplicité**
- Un seul filtre de date : `createdAt`
- Facile à comprendre
- Facile à maintenir

### **2. Performance**
- Requête MongoDB simple
- Pas de `$or` complexe
- Index efficace sur `createdAt`

### **3. Logique Métier Claire**
- "Montrer les commandes créées aujourd'hui"
- Pas de confusion entre création, livraison et paiement
- Chaque date correspond aux commandes créées ce jour-là

---

## 🔄 Ce qui a été Modifié (et Restauré)

### **❌ Modification Récente (Complexe)**
```typescript
// MAUVAIS - Trop complexe
const baseFilter: any = {
  assignedToId: { $ne: null },
  $or: [
    { createdAt: { $gte: startDate, $lte: endDate } },
    { deliveredAt: { $gte: startDate, $lte: endDate } },
    { paidAt: { $gte: startDate, $lte: endDate } }
  ]
}
```

**Problèmes** :
- Filtre complexe avec `$or` sur 3 dates
- Peut créer des doublons
- Difficile à comprendre
- Performance moins bonne

### **✅ Logique Originale Restaurée (Simple)**
```typescript
// BON - Simple et clair
const baseFilter: any = {
  assignedToId: { $ne: null },
  createdAt: { $gte: startDate, $lte: endDate }  // ✅ Uniquement createdAt
}
```

**Avantages** :
- Simple et direct
- Pas de doublons
- Facile à comprendre
- Performance optimale

---

## 📋 Résumé de la Logique Originale

### **Pour `/api/caissiere/delivery-persons/stats`**

1. **Filtrer par date** : `createdAt` entre début et fin de journée
2. **Filtrer par boutique** : `boutiqueId` = boutique de la caissière
3. **Filtrer par livreurs** : `assignedToId` IN (liste des livreurs de la boutique)
4. **Grouper par livreur** : Calculer les stats pour chaque livreur

### **Pour `/api/cashier/payments`**

1. **Filtrer par date** : `createdAt` entre début et fin de journée
2. **Filtrer par statut** : `status` IN ['DELIVERED', 'PAID', 'CLOSED']
3. **Filtrer par boutique** : `boutiqueId` = boutique de la caissière
4. **Filtrer par livreurs** : `assignedToId` IN (liste des livreurs de la boutique)

### **Pour `/api/caissiere/boutiques/cash`**

1. **Récupérer les commandes** : `boutiqueId` + `createdAt`
2. **Récupérer les livreurs** : `role = LIVREUR` + `boutiqueId`
3. **Filtrer en JavaScript** : Pour chaque livreur, filtrer ses commandes

---

## 🎯 Principe Fondamental

**"Une commande créée le jour J appartient à la journée J"**

- Si une commande est créée le 27 janvier à 10h00, elle apparaît dans les stats du 27 janvier
- Même si elle est livrée le 28 janvier
- Même si elle est payée le 29 janvier
- **La date de création détermine la journée**

---

## 📊 Comparaison

| Aspect | Logique Originale | Logique Complexe |
|--------|-------------------|------------------|
| **Filtre date** | `createdAt` uniquement | `$or` sur 3 dates |
| **Simplicité** | ✅ Simple | ❌ Complexe |
| **Performance** | ✅ Optimale | ⚠️ Moins bonne |
| **Compréhension** | ✅ Claire | ❌ Confuse |
| **Maintenance** | ✅ Facile | ❌ Difficile |
| **Doublons** | ✅ Aucun | ⚠️ Possible |

---

## ✅ Conclusion

La logique originale était **simple, efficace et claire** :
- Filtrer par `createdAt` uniquement
- Filtrer par `boutiqueId` de la commande
- Filtrer par `assignedToId` des livreurs de la boutique

Cette logique a été **restaurée** dans tous les fichiers pour revenir à ce qui fonctionnait au départ.

---

**Date** : 2025-01-27  
**Objectif** : Documenter la logique originale pour référence future

