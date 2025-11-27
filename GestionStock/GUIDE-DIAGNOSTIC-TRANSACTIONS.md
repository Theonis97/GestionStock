# 🔍 Guide de Diagnostic - Transactions Non Affichées

## 🚨 Problème : "Toujours rien" - Les transactions ne s'affichent pas

Ce guide vous aidera à identifier et corriger le problème.

---

## 📋 Méthode 1 : Endpoint de Diagnostic API (Recommandé)

### Étape 1 : Accéder à l'endpoint

1. Connectez-vous en tant que **caissière** ou **admin**
2. Ouvrez la console du navigateur (F12)
3. Exécutez cette commande :

```javascript
fetch('/api/caissiere/diagnostic', {
  headers: {
    'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
  }
})
.then(r => r.json())
.then(data => {
  console.log('📊 DIAGNOSTIC COMPLET:', JSON.stringify(data, null, 2))
  
  // Afficher les problèmes
  if (data.diagnostic.problemes.length > 0) {
    console.log('\n❌ PROBLÈMES TROUVÉS:')
    data.diagnostic.problemes.forEach((p, i) => {
      console.log(`\n${i + 1}. ${p.type}`)
      console.log(`   Message: ${p.message}`)
      console.log(`   Sévérité: ${p.severity}`)
      if (p.solution) {
        console.log(`   Solution: ${p.solution}`)
      }
    })
  } else {
    console.log('\n✅ Aucun problème détecté!')
  }
})
```

### Étape 2 : Analyser les résultats

L'endpoint retourne :
- ✅ Informations sur la caissière
- ✅ Informations sur la boutique
- ✅ Liste des livreurs et leur statut
- ✅ Statistiques des commandes
- ❌ **Liste des problèmes détectés avec solutions**

---

## 📋 Méthode 2 : Script de Diagnostic Node.js

### Étape 1 : Préparer le script

Le fichier `diagnostic-caissiere.js` a été créé. Modifiez-le :

1. **Ouvrir** `diagnostic-caissiere.js`
2. **Modifier** la ligne `MONGODB_URI` avec votre URI MongoDB
3. **Optionnel** : Ajouter l'email de la caissière en argument

### Étape 2 : Exécuter le script

```bash
# Avec l'email de la caissière
node diagnostic-caissiere.js email@example.com

# Sans email (trouve la première caissière)
node diagnostic-caissiere.js
```

### Étape 3 : Analyser les résultats

Le script affiche :
- ✅ Informations sur la caissière et sa boutique
- ✅ Liste de tous les livreurs et leur `boutiqueId`
- ✅ Liste des commandes et leurs livreurs assignés
- ❌ **Problèmes identifiés avec solutions MongoDB**

---

## 🔧 Problèmes Courants et Solutions

### Problème 1 : Livreurs avec mauvais `boutiqueId`

**Symptôme** : Le diagnostic montre `DELIVERY_PERSON_WRONG_BOUTIQUE`

**Solution** :

```javascript
// Dans MongoDB Shell ou via script
db.users.updateOne(
  { _id: ObjectId("ID_DU_LIVREUR") },
  { $set: { boutiqueId: ObjectId("ID_DE_LA_BOUTIQUE_INTECH") } }
)
```

**Ou via l'interface** :
1. Aller dans `/users`
2. Trouver le livreur
3. Modifier son `boutiqueId`
4. Enregistrer

---

### Problème 2 : Aucun livreur actif

**Symptôme** : `NO_ACTIVE_DELIVERY_PERSONS`

**Solution** :

```javascript
// Activer tous les livreurs de la boutique
db.users.updateMany(
  { 
    role: 'LIVREUR',
    boutiqueId: ObjectId("ID_DE_LA_BOUTIQUE_INTECH")
  },
  { $set: { isActive: true } }
)
```

---

### Problème 3 : Commandes sans livreur assigné

**Symptôme** : `NO_ASSIGNED_ORDERS`

**Solution** : Assigner les commandes à des livreurs via l'interface `/deliveries`

---

### Problème 4 : Dates incorrectes

**Symptôme** : Les commandes existent mais ne s'affichent pas pour la date sélectionnée

**Vérification** :

```javascript
// Vérifier les dates des commandes
db.orders.find({
  boutiqueId: ObjectId("ID_DE_LA_BOUTIQUE_INTECH"),
  assignedToId: { $ne: null }
}).forEach(order => {
  print(`Commande ${order.orderNumber}:`)
  print(`  Créée: ${order.createdAt}`)
  print(`  Livrée: ${order.deliveredAt || 'Non'}`)
  print(`  Payée: ${order.paidAt || 'Non'}`)
})
```

---

## 🎯 Checklist de Vérification Rapide

Cochez chaque point :

- [ ] La caissière a un `boutiqueId` défini
- [ ] La boutique existe dans la base de données
- [ ] Les livreurs ont un `boutiqueId` correspondant à la boutique
- [ ] Les livreurs sont `isActive: true`
- [ ] Les commandes ont un `assignedToId` (livreur assigné)
- [ ] Les commandes ont des dates (`createdAt`, `deliveredAt`, ou `paidAt`)
- [ ] Les dates correspondent à la période recherchée

---

## 📊 Vérification Manuelle dans MongoDB

Si vous avez accès à MongoDB directement :

```javascript
// 1. Trouver la boutique Intech
const boutique = db.boutiques.findOne({ name: /intech/i })
print(`Boutique: ${boutique.name} (${boutique._id})`)

// 2. Trouver la caissière
const caissiere = db.users.findOne({ role: 'CAISSIERE_BOUTIQUE' })
print(`Caissière: ${caissiere.email}, boutiqueId: ${caissiere.boutiqueId}`)

// 3. Vérifier les livreurs
const livreurs = db.users.find({ 
  role: 'LIVREUR',
  boutiqueId: boutique._id
}).toArray()
print(`\nLivreurs dans la boutique: ${livreurs.length}`)
livreurs.forEach(l => {
  print(`  - ${l.firstName} ${l.lastName}: ${l.isActive ? 'Actif' : 'Inactif'}`)
})

// 4. Vérifier les commandes
const commandes = db.orders.find({
  boutiqueId: boutique._id,
  assignedToId: { $ne: null }
}).toArray()
print(`\nCommandes avec livreur: ${commandes.length}`)

// 5. Vérifier la correspondance
commandes.forEach(c => {
  const livreur = db.users.findOne({ _id: c.assignedToId })
  if (livreur.boutiqueId?.toString() !== boutique._id.toString()) {
    print(`\n⚠️ PROBLÈME: Commande ${c.orderNumber}`)
    print(`   Livreur: ${livreur.firstName} ${livreur.lastName}`)
    print(`   boutiqueId livreur: ${livreur.boutiqueId}`)
    print(`   boutiqueId attendu: ${boutique._id}`)
  }
})
```

---

## 🚀 Après Correction

1. **Rafraîchir** le dashboard de la caissière
2. **Vérifier les logs** du serveur - vous devriez voir :
   ```
   ✅ X livreurs trouvés pour la boutique ...
   ✅ Filtre appliqué: assignedToId IN [X livreurs]
   📊 X commandes trouvées pour la date ...
   ```
3. **Vérifier les transactions** - elles devraient maintenant s'afficher

---

## 📞 Si le Problème Persiste

Si après avoir suivi ce guide le problème persiste :

1. **Exécutez le diagnostic** et copiez les résultats complets
2. **Vérifiez les logs du serveur** (console Node.js)
3. **Vérifiez la console du navigateur** (F12)
4. **Notez** :
   - Le nombre de livreurs trouvés
   - Le nombre de commandes trouvées
   - Les erreurs éventuelles

---

**Dernière mise à jour** : 2025-01-27

