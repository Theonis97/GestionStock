# 🔧 Correction : Livreurs avec Transactions mais BoutiqueId Incorrect

## ❌ Problème Identifié

Les livreurs de la boutique Intech ont fait des transactions, mais ils n'apparaissent pas dans les statistiques de la caissière car leur `boutiqueId` ne correspond pas exactement à celui de la boutique.

## 🔍 Diagnostic

Le code a été amélioré pour :
1. ✅ Utiliser ObjectId directement dans MongoDB (plus fiable)
2. ✅ Détecter automatiquement les livreurs avec des transactions mais un mauvais `boutiqueId`
3. ✅ Afficher des logs détaillés pour identifier le problème

## 📊 Vérification dans les Logs

Quand vous accédez au dashboard de la caissière, regardez les logs du serveur. Vous verrez :

```
⚠️ ATTENTION: X commandes trouvées pour cette boutique, mais aucun livreur trouvé avec boutiqueId=...
⚠️ IDs des livreurs assignés aux commandes: [...]
⚠️ Détails des livreurs assignés: [
  {
    name: "Nom Livreur",
    boutiqueId: "DIFFERENT_ID" ou "NULL"
  }
]
```

Cela vous indiquera :
- Quels livreurs ont des transactions
- Quel est leur `boutiqueId` actuel
- Quel `boutiqueId` ils devraient avoir

## ✅ Solution : Corriger les Livreurs

### Méthode 1 : Via l'Interface Admin

1. Aller dans `/users`
2. Trouver le livreur concerné
3. Cliquer "Modifier"
4. Sélectionner la bonne boutique (Intech)
5. Enregistrer

### Méthode 2 : Script de Correction Automatique

Créez un fichier `fix-livreurs-boutique.js` :

```javascript
const { MongoClient, ObjectId } = require('mongodb')

const MONGODB_URI = process.env.MONGODB_URI || 'votre_uri_mongodb'
const BOUTIQUE_INTECH_ID = 'ID_DE_LA_BOUTIQUE_INTECH' // Remplacer par l'ID réel

async function fixLivreursBoutique() {
  const client = new MongoClient(MONGODB_URI)
  
  try {
    await client.connect()
    const db = client.db()
    
    // 1. Trouver toutes les commandes de la boutique Intech avec des livreurs assignés
    const orders = await db.collection('orders').find({
      boutiqueId: new ObjectId(BOUTIQUE_INTECH_ID),
      assignedToId: { $ne: null }
    }).toArray()
    
    console.log(`📦 ${orders.length} commandes trouvées pour la boutique Intech`)
    
    // 2. Récupérer les IDs uniques des livreurs assignés
    const deliveryPersonIds = [...new Set(orders.map(o => o.assignedToId.toString()))]
    console.log(`👥 ${deliveryPersonIds.length} livreurs uniques trouvés`)
    
    // 3. Vérifier et corriger chaque livreur
    for (const dpId of deliveryPersonIds) {
      const deliveryPerson = await db.collection('users').findOne({
        _id: new ObjectId(dpId),
        role: 'LIVREUR'
      })
      
      if (!deliveryPerson) {
        console.log(`⚠️ Livreur ${dpId} non trouvé`)
        continue
      }
      
      const currentBoutiqueId = deliveryPerson.boutiqueId?.toString()
      const targetBoutiqueId = BOUTIQUE_INTECH_ID
      
      if (currentBoutiqueId !== targetBoutiqueId) {
        console.log(`🔧 Correction: ${deliveryPerson.firstName} ${deliveryPerson.lastName}`)
        console.log(`   Ancien boutiqueId: ${currentBoutiqueId || 'NULL'}`)
        console.log(`   Nouveau boutiqueId: ${targetBoutiqueId}`)
        
        await db.collection('users').updateOne(
          { _id: new ObjectId(dpId) },
          { $set: { boutiqueId: new ObjectId(targetBoutiqueId) } }
        )
        
        console.log(`   ✅ Corrigé`)
      } else {
        console.log(`✅ ${deliveryPerson.firstName} ${deliveryPerson.lastName} - Déjà correct`)
      }
    }
    
    console.log(`\n✅ Correction terminée !`)
    
  } catch (error) {
    console.error('❌ Erreur:', error)
  } finally {
    await client.close()
  }
}

fixLivreursBoutique()
```

**Pour exécuter le script :**
```bash
node fix-livreurs-boutique.js
```

### Méthode 3 : Requête MongoDB Directe

Connectez-vous à MongoDB et exécutez :

```javascript
// 1. Trouver l'ID de la boutique Intech
db.boutiques.findOne({ name: /intech/i })

// 2. Trouver les livreurs avec des commandes pour cette boutique mais un mauvais boutiqueId
const boutiqueId = ObjectId("ID_DE_LA_BOUTIQUE_INTECH")
const orders = db.orders.find({ boutiqueId: boutiqueId, assignedToId: { $ne: null } }).toArray()
const deliveryPersonIds = [...new Set(orders.map(o => o.assignedToId))]

// 3. Vérifier chaque livreur
deliveryPersonIds.forEach(dpId => {
  const dp = db.users.findOne({ _id: dpId, role: 'LIVREUR' })
  if (dp && dp.boutiqueId?.toString() !== boutiqueId.toString()) {
    print(`Livreur: ${dp.firstName} ${dp.lastName}`)
    print(`  Ancien boutiqueId: ${dp.boutiqueId || 'NULL'}`)
    print(`  Nouveau boutiqueId: ${boutiqueId}`)
    
    // Corriger
    db.users.updateOne(
      { _id: dpId },
      { $set: { boutiqueId: boutiqueId } }
    )
    print(`  ✅ Corrigé`)
  }
})
```

## 🔍 Vérification Après Correction

Après avoir corrigé les livreurs :

1. **Rafraîchir le dashboard de la caissière**
2. **Vérifier les logs** - vous devriez voir :
   ```
   ✅ X livreurs trouvés pour la boutique ...
   ✅ Filtre appliqué: assignedToId IN [X livreurs]
   📊 X commandes trouvées pour la date ...
   ```
3. **Vérifier les transactions** - elles devraient maintenant s'afficher

## 📝 Prévention

Pour éviter ce problème à l'avenir :

1. ✅ **Lors de la création d'un livreur** : Toujours spécifier le `boutiqueId`
2. ✅ **Lors de l'assignation d'une commande** : Vérifier que le livreur appartient à la bonne boutique
3. ✅ **Validation automatique** : Le code vérifie maintenant automatiquement la correspondance

## 🎯 Résumé

**Problème** : Les livreurs ont des transactions mais leur `boutiqueId` ne correspond pas à la boutique Intech.

**Solution** : Corriger le `boutiqueId` de chaque livreur pour qu'il corresponde à l'ID de la boutique Intech.

**Méthode recommandée** : Utiliser le script de correction automatique (Méthode 2) qui trouve et corrige tous les livreurs en une seule fois.

---

**Dernière mise à jour** : 2025-01-27

