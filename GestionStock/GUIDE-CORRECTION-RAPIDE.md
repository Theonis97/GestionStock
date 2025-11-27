# 🚨 GUIDE CORRECTION RAPIDE - Dashboard Caissière

## ⚡ Problème Actuel

**Ce que vous voyez** : "Aucune donnée trouvée" + Date 12/11/2025

**Cause** : Les livreurs n'ont pas le bon `boutiqueId` dans MongoDB

---

## ✅ SOLUTION EN 3 ÉTAPES (5 minutes)

### **Étape 1 : Exécuter le Script de Correction**

Ouvrez un terminal dans le dossier du projet et exécutez :

```bash
node fix-boutiqueid-now.js
```

**Ce que le script fait** :
- ✅ Se connecte à MongoDB
- ✅ Trouve tous les livreurs avec des commandes pour votre boutique
- ✅ Corrige leur `boutiqueId` automatiquement
- ✅ Affiche le nombre de corrections effectuées

**Résultat attendu** :
```
✅ 3 livreur(s) corrigé(s)
✓ 1 livreur(s) déjà correct(s)
📦 25 commande(s) concernée(s)

✅ Livreurs avec le bon boutiqueId maintenant:
   ✅ Jade
   ✅ Hervé
   ✅ Marie
```

---

### **Étape 2 : Redémarrer le Serveur**

Dans le terminal où votre serveur tourne :

```bash
# 1. Arrêtez le serveur (Ctrl+C)
# 2. Redémarrez
npm run dev
```

Attendez que le serveur redémarre complètement.

---

### **Étape 3 : Rafraîchir le Dashboard**

Dans votre navigateur :

1. Appuyez sur **F5** pour rafraîchir la page
2. **OU** Videz le cache (Ctrl+Shift+Delete) puis F5

---

## 📊 Résultat Attendu

Après ces 3 étapes, vous devriez voir :

```
✅ Livreurs actifs: 3 (au lieu de 0)
✅ Commandes livrées: 12 (au lieu de 0)
✅ Ventes totales: 45 000 FCFA (au lieu de 0)
✅ Impayés: 5 000 FCFA (au lieu de 0)

Table des livreurs:
┌─────────────────┬───────────┬────────────┬──────────┬─────────┐
│ Livreur         │ Commandes │ Ventes     │ Encaissé │ Actions │
├─────────────────┼───────────┼────────────┼──────────┼─────────┤
│ Jade            │ 8         │ 25 000 FCFA│ 20 000   │ 👁️ 🔒  │
│ Hervé           │ 4         │ 15 000 FCFA│ 15 000   │ 👁️ 🔒  │
│ Marie           │ 5         │ 20 000 FCFA│ 18 000   │ 👁️ 🔒  │
└─────────────────┴───────────┴────────────┴──────────┴─────────┘
```

---

## ⚠️ Si Ça Ne Fonctionne Toujours Pas

### **Vérification 1 : MongoDB est-il démarré ?**

```bash
# Vérifiez que MongoDB tourne
# Windows : Gestionnaire des tâches → Services → MongoDB
# Linux/Mac : sudo systemctl status mongod
```

### **Vérification 2 : URI MongoDB correcte ?**

Vérifiez dans `.env` ou `.env.local` :

```
MONGODB_URI=mongodb://localhost:27017/intech-stock
```

### **Vérification 3 : Regardez les logs du script**

Si le script affiche des erreurs, vérifiez :
- La connexion MongoDB
- Les permissions
- Le nom de la base de données

---

## 🔧 Correction Manuelle (Alternative)

Si le script ne fonctionne pas, utilisez MongoDB Shell :

```bash
# 1. Connectez-vous à MongoDB
mongosh

# 2. Sélectionnez la base
use intech-stock

# 3. Exécutez la correction
const boutiqueId = ObjectId("6903ef549fa237ea24a6976f")
const commandes = db.orders.find({
  boutiqueId: boutiqueId,
  assignedToId: { $ne: null }
}).toArray()

const livreursIds = [...new Set(commandes.map(c => c.assignedToId))]

print(`${livreursIds.length} livreur(s) à corriger`)

livreursIds.forEach(livreurId => {
  const result = db.users.updateOne(
    { _id: livreurId, role: "LIVREUR" },
    { $set: { boutiqueId: boutiqueId } }
  )
  
  if (result.modifiedCount > 0) {
    const livreur = db.users.findOne({ _id: livreurId })
    print(`✅ ${livreur.firstName} ${livreur.lastName} corrigé`)
  }
})

print("\n✅ TERMINÉ! Redémarrez le serveur.")
```

---

## 📋 Vérification Finale

Pour confirmer que tout est correct :

```javascript
// Dans MongoDB Shell
use intech-stock

const boutiqueId = ObjectId("6903ef549fa237ea24a6976f")

// Compter les livreurs avec le bon boutiqueId
const livreursCorrects = db.users.countDocuments({
  role: "LIVREUR",
  boutiqueId: boutiqueId
})

print(`✅ ${livreursCorrects} livreur(s) avec le bon boutiqueId`)

// Compter les commandes
const commandes = db.orders.countDocuments({
  boutiqueId: boutiqueId,
  assignedToId: { $ne: null }
})

print(`📦 ${commandes} commande(s) de la boutique`)

if (livreursCorrects > 0 && commandes > 0) {
  print("\n✅ Tout est correct!")
  print("Redémarrez le serveur et rafraîchissez le dashboard.")
} else {
  print("\n❌ Problème détecté. Exécutez la correction manuelle.")
}
```

---

## 🎯 Résumé des Commandes

```bash
# 1. Correction
node fix-boutiqueid-now.js

# 2. Redémarrage
npm run dev

# 3. Rafraîchissement
# F5 dans le navigateur
```

**C'est tout ! En 3 commandes, le problème est résolu.**

---

**Dernière mise à jour** : 2025-01-27

