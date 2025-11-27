# ✅ CORRECTION DE LA LOGIQUE DE BOUTIQUE

## 🎯 Problème résolu

**Problème** : Le `boutiqueId` des livreurs dans MongoDB peut être incorrect ou manquant.

**Solution** : Au lieu de filtrer par `boutiqueId` du livreur, on filtre maintenant par `boutiqueId` de la **commande**.

---

## 📋 Fichiers corrigés

### 1. **app/api/caissiere/delivery-persons/stats/route.ts**

**AVANT** :
```typescript
// Récupérer les livreurs de cette boutique
const deliveryPersonsInBoutique = await mongoClient.users.find({
  role: 'LIVREUR',
  boutiqueId: boutiqueIdObjectId  // ❌ Peut être incorrect
}).toArray()
```

**APRÈS** :
```typescript
// Si caissière de boutique, filtrer par boutique de la commande
if (user.role === 'CAISSIERE_BOUTIQUE' && user.boutiqueId) {
  const boutiqueIdObjectId = new ObjectId(user.boutiqueId)
  baseFilter.boutiqueId = boutiqueIdObjectId  // ✅ Filtre sur la commande
}
```

---

### 2. **app/api/users/route.ts**

**AVANT** :
```typescript
if (user.role === 'CAISSIERE_BOUTIQUE') {
  filter.boutiqueId = user.boutiqueId  // ❌ Filtre sur le livreur
}
```

**APRÈS** :
```typescript
// Récupérer les IDs des livreurs qui ont des commandes pour cette boutique
const ordersInBoutique = await mongoClient.orders.find({
  boutiqueId: boutiqueIdObjectId,
  assignedToId: { $ne: null }
}).toArray()

const deliveryPersonIds = [...new Set(ordersInBoutique.map(o => o.assignedToId))]
filter._id = { $in: deliveryPersonIds }  // ✅ Filtre sur les livreurs qui ont des commandes
```

---

### 3. **app/api/caissiere/delivery-persons/close-day/route.ts**

**AVANT** :
```typescript
// Vérifier que le livreur appartient à sa boutique
if (deliveryPerson.boutiqueId?.toString() !== user.boutiqueId) {
  return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
}
```

**APRÈS** :
```typescript
// Vérifier que le livreur a des commandes pour sa boutique
const orderInBoutique = await mongoClient.orders.findOne({
  assignedToId: new ObjectId(deliveryPersonId),
  boutiqueId: boutiqueIdObjectId
})

if (!orderInBoutique) {
  return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
}

// Filtrer les commandes par boutique
if (user.role === 'CAISSIERE_BOUTIQUE' && user.boutiqueId) {
  ordersFilter.boutiqueId = boutiqueIdObjectId  // ✅ Filtre sur la commande
}
```

---

### 4. **app/api/cashier/payments/route.ts**

**AVANT** :
```typescript
// Récupérer les livreurs de cette boutique
const deliveryPersonsInBoutique = await mongoClient.users.find({
  role: 'LIVREUR',
  boutiqueId: boutiqueIdObjectId  // ❌ Peut être incorrect
}).toArray()
```

**APRÈS** :
```typescript
// Filtrer par boutique de la commande uniquement
if (user.role === 'CAISSIERE_BOUTIQUE' && user.boutiqueId) {
  const boutiqueIdObjectId = new ObjectId(user.boutiqueId)
  baseFilter.boutiqueId = boutiqueIdObjectId  // ✅ Filtre sur la commande
}
```

---

## 🎯 Résultat

✅ **Plus besoin de corriger le `boutiqueId` des livreurs dans MongoDB !**

Le système fonctionne maintenant en se basant sur les **commandes** :
- Chaque commande a un `boutiqueId` correct
- Chaque commande a un `assignedToId` (le livreur)
- On trouve les livreurs d'une boutique en cherchant les commandes de cette boutique

---

## 🚀 Testez maintenant

1. ✅ **Serveur redémarré**
2. ✅ **Rafraîchir le navigateur** (F5)
3. ✅ **Aller dans le dashboard caissière**
4. ✅ **Vérifier "Mes Livreurs"**

**Vous devriez maintenant voir tous les livreurs qui ont des commandes pour votre boutique !**

---

## 📊 Logique finale

```
Caissière de la Boutique "Intech" (ID: 6903ef549fa237ea24a6976f)
  ↓
Cherche toutes les commandes avec boutiqueId = "6903ef549fa237ea24a6976f"
  ↓
Récupère tous les livreurs assignés à ces commandes (assignedToId)
  ↓
Affiche ces livreurs dans "Mes Livreurs"
  ↓
Permet de clôturer uniquement ces livreurs
```

**C'est simple, robuste, et ça fonctionne même si le `boutiqueId` du livreur est incorrect !** ✅

