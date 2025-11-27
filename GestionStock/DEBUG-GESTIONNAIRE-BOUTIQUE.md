# 🐛 Debug - Gestionnaire de Boutique Intech

## 🎯 Problème Rapporté

Le gestionnaire de boutique Intech ne voit pas :
1. ❌ Ses livreurs
2. ❌ Les produits affectés à sa boutique  
3. ❌ Les commandes de sa boutique

---

## 🔍 Points à Vérifier

### **1. L'utilisateur a-t-il une boutique assignée ?**

**Vérification dans la base de données :**
```javascript
// Dans MongoDB Compass ou mongosh
db.users.findOne({ email: "EMAIL_DU_GESTIONNAIRE" })
```

**Ce qu'on doit voir :**
```json
{
  "_id": ObjectId("..."),
  "email": "gestionnaire@intech.ga",
  "role": "GESTIONNAIRE_BOUTIQUE",
  "boutiqueId": ObjectId("..."),  // ⚠️ DOIT ÊTRE PRÉSENT
  "firstName": "...",
  "lastName": "..."
}
```

**❌ Si `boutiqueId` est `null` ou absent :**
- Le gestionnaire ne peut rien voir
- **Solution :** Assigner la boutique manuellement

---

### **2. La boutique Intech Gabon existe-t-elle ?**

**Vérification :**
```javascript
db.boutiques.find({ name: /intech/i })
```

**Ce qu'on doit voir :**
```json
{
  "_id": ObjectId("..."),
  "name": "Intech Gabon",
  "address": "...",
  "phone": "...",
  "isActive": true
}
```

**❌ Si la boutique n'existe pas :**
- Créer la boutique via l'interface Admin

---

### **3. Les livreurs sont-ils assignés à Intech Gabon ?**

**Vérification :**
```javascript
db.users.find({
  role: "LIVREUR",
  boutiqueId: ObjectId("ID_DE_LA_BOUTIQUE_INTECH")
})
```

**Ce qu'on doit voir :**
```json
[
  {
    "_id": ObjectId("..."),
    "role": "LIVREUR",
    "boutiqueId": ObjectId("..."),  // ⚠️ DOIT correspondre à Intech Gabon
    "firstName": "Jean",
    "lastName": "Dupont"
  }
]
```

**❌ Si aucun livreur trouvé :**
- Les livreurs n'ont pas de `boutiqueId`
- Ou le `boutiqueId` ne correspond pas à Intech Gabon
- **Solution :** Mettre à jour les livreurs

---

### **4. Les produits sont-ils affectés à la boutique ?**

**Vérification :**
```javascript
db.stockItems.find({
  boutiqueId: ObjectId("ID_DE_LA_BOUTIQUE_INTECH")
})
```

**Ce qu'on doit voir :**
```json
[
  {
    "_id": ObjectId("..."),
    "boutiqueId": ObjectId("..."),
    "warehouseProductId": ObjectId("..."),
    "quantity": 50
  }
]
```

**❌ Si aucun produit trouvé :**
- Aucun produit n'a été affecté à la boutique
- **Solution :** Affecter des produits depuis le warehouse

---

### **5. Les commandes sont-elles liées à la boutique ?**

**Vérification :**
```javascript
db.orders.find({
  boutiqueId: ObjectId("ID_DE_LA_BOUTIQUE_INTECH")
})
```

---

## 🛠️ Solutions Possibles

### **Solution 1 : Assigner la boutique au gestionnaire**

**Via MongoDB :**
```javascript
db.users.updateOne(
  { email: "gestionnaire@intech.ga" },
  { 
    $set: { 
      boutiqueId: ObjectId("ID_DE_LA_BOUTIQUE_INTECH"),
      updatedAt: new Date()
    } 
  }
)
```

**Via l'interface Admin :**
1. Se connecter en tant qu'ADMIN
2. Aller sur `/users`
3. Modifier le gestionnaire
4. Sélectionner "Intech Gabon" dans le dropdown
5. Sauvegarder

---

### **Solution 2 : Assigner la boutique aux livreurs**

**Via MongoDB (pour plusieurs livreurs) :**
```javascript
db.users.updateMany(
  { 
    role: "LIVREUR",
    // Ajouter des conditions pour identifier les bons livreurs
    firstName: { $in: ["Jean", "Marie", "Paul"] }
  },
  { 
    $set: { 
      boutiqueId: ObjectId("ID_DE_LA_BOUTIQUE_INTECH"),
      updatedAt: new Date()
    } 
  }
)
```

**Via l'interface Admin :**
1. Se connecter en tant qu'ADMIN
2. Aller sur `/users`
3. Pour chaque livreur concerné :
   - Cliquer "Modifier"
   - Sélectionner "Intech Gabon"
   - Sauvegarder

---

### **Solution 3 : Vérifier les permissions de l'API**

L'API `/api/users?role=LIVREUR&boutiqueId=XXX` devrait fonctionner.

**Test dans le navigateur (Console F12) :**
```javascript
const token = localStorage.getItem('auth_token')
fetch('/api/users?role=LIVREUR&boutiqueId=VOTRE_BOUTIQUE_ID', {
  headers: { 'Authorization': `Bearer ${token}` }
})
.then(r => r.json())
.then(data => console.log('Livreurs:', data))
```

---

### **Solution 4 : Affecter des produits à la boutique**

**Via l'interface Gestionnaire de Stock :**
1. Se connecter en tant que GESTIONNAIRE_STOCK ou ADMIN
2. Aller sur `/warehouse`
3. Cliquer sur un produit
4. Cliquer "Affecter à une boutique"
5. Choisir "Intech Gabon"
6. Saisir la quantité
7. Sauvegarder

---

## 🧪 Script de Test

Un script de test a été créé : `test-gestionnaire-boutique.js`

**Pour l'utiliser :**

1. **Récupérer le token** :
   - Se connecter en tant que gestionnaire Intech
   - Ouvrir la console (F12)
   - Exécuter : `localStorage.getItem('auth_token')`
   - Copier le token

2. **Modifier le script** :
   - Ouvrir `test-gestionnaire-boutique.js`
   - Remplacer `VOTRE_TOKEN_ICI` par le vrai token

3. **Exécuter** :
   ```bash
   node test-gestionnaire-boutique.js
   ```

**Le script va vérifier :**
- ✅ Le profil utilisateur
- ✅ La boutique assignée
- ✅ Les livreurs de la boutique
- ✅ Le stock de la boutique
- ✅ Les affectations
- ✅ Les commandes

---

## 📋 Checklist de Vérification

- [ ] Le gestionnaire a un `boutiqueId` dans la base
- [ ] La boutique "Intech Gabon" existe
- [ ] Au moins 1 livreur a `boutiqueId = Intech Gabon`
- [ ] Au moins 1 produit est affecté à Intech Gabon (dans `stockItems`)
- [ ] L'API `/api/users?role=LIVREUR&boutiqueId=XXX` retourne des livreurs
- [ ] L'API `/api/boutiques/:id/stock` retourne des produits
- [ ] L'API `/api/boutiques/:id/assignments` retourne des affectations

---

## 🔧 Commandes Utiles MongoDB

### **Trouver l'ID de la boutique Intech :**
```javascript
const intech = db.boutiques.findOne({ name: /intech/i })
print("ID:", intech._id)
```

### **Lister tous les utilisateurs avec leur boutique :**
```javascript
db.users.aggregate([
  {
    $lookup: {
      from: "boutiques",
      localField: "boutiqueId",
      foreignField: "_id",
      as: "boutique"
    }
  },
  {
    $project: {
      email: 1,
      firstName: 1,
      lastName: 1,
      role: 1,
      "boutique.name": 1
    }
  }
])
```

### **Compter les livreurs par boutique :**
```javascript
db.users.aggregate([
  { $match: { role: "LIVREUR" } },
  { $group: { _id: "$boutiqueId", count: { $sum: 1 } } },
  {
    $lookup: {
      from: "boutiques",
      localField: "_id",
      foreignField: "_id",
      as: "boutique"
    }
  }
])
```

### **Compter les produits par boutique :**
```javascript
db.stockItems.aggregate([
  { $group: { _id: "$boutiqueId", total: { $sum: "$quantity" }, count: { $sum: 1 } } },
  {
    $lookup: {
      from: "boutiques",
      localField: "_id",
      foreignField: "_id",
      as: "boutique"
    }
  }
])
```

---

## 🎯 Scénario Typique du Problème

**Situation :**
1. Un gestionnaire de boutique est créé
2. ✅ Il se connecte avec succès
3. ❌ Mais il ne voit rien dans son dashboard

**Cause la Plus Fréquente :**
- Le gestionnaire n'a **pas de `boutiqueId`** assigné lors de la création
- Ou le `boutiqueId` est incorrect

**Solution Rapide :**
```javascript
// 1. Trouver l'ID de la boutique
const intech = db.boutiques.findOne({ name: "Intech Gabon" })
const boutiqueId = intech._id

// 2. Assigner au gestionnaire
db.users.updateOne(
  { email: "gestionnaire@intech.ga" },
  { $set: { boutiqueId: boutiqueId } }
)

// 3. Le gestionnaire doit se reconnecter pour que le nouveau token inclue boutiqueId
```

---

## 📊 Vérification Visuelle

### **Ce que le gestionnaire DOIT voir :**

#### **Dashboard (`/`)** :
- 📦 Nombre de produits en stock
- 👥 Liste des livreurs
- 📋 Affectations récentes
- 🔔 Notifications

#### **Page Livreurs (`/boutique/delivery-persons`)** :
- Liste des livreurs avec photo, nom, téléphone
- Type de véhicule
- Statut (actif/inactif)

#### **Page Produits (`/boutique/products`)** :
- Liste des produits de la boutique
- Quantité disponible
- Prix
- Actions (demander réapprovisionnement)

#### **Page Commandes (`/deliveries`)** :
- Commandes de sa boutique uniquement
- Possibilité d'assigner à ses livreurs

---

## 🚨 Messages d'Erreur Communs

### **"Aucune boutique associée"**
- Le `boutiqueId` est `null` ou absent
- Solution : Assigner la boutique

### **"Accès non autorisé à cette boutique"**
- L'utilisateur essaie d'accéder à une autre boutique
- Vérifier que le `boutiqueId` correspond

### **Aucun livreur affiché**
- Les livreurs n'ont pas de `boutiqueId`
- Ou le `boutiqueId` des livreurs ≠ `boutiqueId` du gestionnaire
- Solution : Mettre à jour les livreurs

### **Aucun produit affiché**
- Aucun `stockItem` avec le `boutiqueId` de la boutique
- Solution : Affecter des produits depuis le warehouse

---

**Date de Création :** 31 Octobre 2025  
**Statut :** 🔍 Document de Debug

