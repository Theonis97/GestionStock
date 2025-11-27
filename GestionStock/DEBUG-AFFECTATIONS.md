# 🔧 DEBUG: Erreur "Produit non trouvé"

## ✅ PROBLÈME RÉSOLU !

### **Ce qui a été corrigé** :

L'API demandait un champ `assignedById` qui n'était pas envoyé par le formulaire.

**Avant** :
```javascript
// Frontend envoyait:
{
  warehouseProductId: "...",
  boutiqueId: "...",
  quantity: 10
}

// API attendait:
{
  warehouseProductId: "...",
  boutiqueId: "...",
  quantity: 10,
  assignedById: "..."  // ❌ MANQUANT !
}
```

**Maintenant** :
- ✅ L'API utilise automatiquement l'utilisateur connecté comme `assignedById`
- ✅ Plus besoin d'envoyer ce champ depuis le frontend
- ✅ Les messages d'erreur sont plus clairs

---

## 🚀 TESTEZ MAINTENANT

### **Étape 1 : Vérifier que vous avez des produits**

1. Allez dans **"Grand Dépôt"** : `/warehouse`
2. Vérifiez que vous avez au moins 1 produit avec du stock

**Si vous n'avez pas de produits** :
- Allez dans `/warehouse/products/new`
- Créez un produit

---

### **Étape 2 : Créer une affectation**

1. Allez dans **"Affectations"** : `/warehouse/assignments`
2. Cliquez sur **"+ Nouvelle Affectation"**
3. Remplissez le formulaire :
   - **Produit** : Sélectionnez un produit (la liste devrait afficher vos produits)
   - **Boutique** : Sélectionnez une boutique
   - **Quantité** : Entrez une quantité (inférieure au stock disponible)
4. Cliquez sur **"Créer l'affectation"**

---

## 🔍 SI L'ERREUR PERSISTE

### **Vérification 1 : Ouvrez la Console du Navigateur**

1. Appuyez sur **F12**
2. Allez dans l'onglet **"Console"**
3. Créez une affectation
4. Regardez les messages :

```
📦 Données d'affectation reçues: {...}
👤 Utilisateur connecté: ...
```

**Si vous voyez** :
- `❌ Produit non trouvé: ...` → Le produit n'existe pas dans la base
- `❌ Boutique non trouvée: ...` → La boutique n'existe pas
- `❌ Stock insuffisant: ...` → Pas assez de stock

---

### **Vérification 2 : Vérifier les produits dans la base**

Ouvrez **MongoDB Compass** et vérifiez :

```
Collection: warehouseProducts
Nombre de documents: ? (devrait être > 0)
```

**Si = 0** : Vous n'avez pas de produits, créez-en !

---

### **Vérification 3 : Vérifier que le formulaire envoie les bonnes données**

Dans la console du navigateur, avant de créer l'affectation, vérifiez :

```javascript
console.log('Products:', products)  // Doit afficher vos produits
console.log('Boutiques:', boutiques)  // Doit afficher vos boutiques
```

**Si les listes sont vides** : Les API `/api/warehouse/products` ou `/api/boutiques` ne retournent pas de données.

---

## 📋 CHECKLIST DE VÉRIFICATION

Avant de créer une affectation, assurez-vous que :

- [ ] Vous avez au moins 1 **catégorie** créée
- [ ] Vous avez au moins 1 **boutique** créée
- [ ] Vous avez au moins 1 **produit** dans le Grand Dépôt
- [ ] Le produit a un **stock > 0**
- [ ] Vous êtes **connecté** en tant qu'ADMIN ou GESTIONNAIRE_STOCK
- [ ] Le serveur est **démarré** (`npm run dev`)

---

## 💡 ERREURS COURANTES ET SOLUTIONS

### **1. "Produit non trouvé"**

**Cause** : Le produit n'existe pas dans `warehouseProducts`

**Solution** :
1. Allez dans `/warehouse/products/new`
2. Créez un produit
3. Réessayez

---

### **2. "Boutique non trouvée"**

**Cause** : La boutique n'existe pas

**Solution** :
1. Allez dans `/boutiques`
2. Créez une boutique
3. Réessayez

---

### **3. "Stock insuffisant. Stock disponible: 0 Pièce"**

**Cause** : Le produit a un stock = 0

**Solution** :
1. Allez dans `/warehouse`
2. Cliquez sur le produit
3. Augmentez le stock (cliquez sur "Alimenter le Stock")
4. Réessayez

---

### **4. "Tous les champs sont requis"**

**Cause** : Un champ obligatoire n'est pas rempli

**Solution** :
1. Vérifiez que vous avez sélectionné un **produit**
2. Vérifiez que vous avez sélectionné une **boutique**
3. Vérifiez que la **quantité** est > 0

---

### **5. Le menu déroulant "Produit" est vide**

**Cause** : Aucun produit n'est chargé depuis l'API

**Solution** :
1. Vérifiez que vous avez créé des produits
2. Vérifiez dans la console : `GET /api/warehouse/products 200`
3. Si l'API retourne une erreur, créez d'abord des produits

---

## 🎯 ORDRE RECOMMANDÉ

Si vous partez de zéro, créez dans CET ORDRE :

```
1. Catégories (au moins 1)
   ↓
2. Boutiques (au moins 1)
   ↓
3. Produits (au moins 1 avec stock > 0)
   ↓
4. Affectations (maintenant ça devrait marcher !)
```

---

## 🔄 REDÉMARRER LE SERVEUR

Après les modifications, redémarrez le serveur :

```bash
# Arrêter le serveur (Ctrl+C)
# Puis redémarrer
npm run dev
```

Puis rafraîchissez le navigateur : **F5**

---

## ✅ RÉSUMÉ DES CORRECTIONS

1. ✅ L'API utilise maintenant l'utilisateur connecté automatiquement
2. ✅ Plus besoin d'envoyer `assignedById` depuis le formulaire
3. ✅ Messages d'erreur plus clairs et détaillés
4. ✅ Logs dans la console pour déboguer
5. ✅ Affichage correct des erreurs dans le frontend

---

**Tout devrait maintenant fonctionner ! 🎉**

Si le problème persiste, vérifiez la console du navigateur (F12) pour voir les messages d'erreur détaillés.

