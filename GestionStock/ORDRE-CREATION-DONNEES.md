# 📋 ORDRE DE CRÉATION DES DONNÉES

## ⚠️ IMPORTANT

Après avoir supprimé toutes les données, vous devez les recréer **dans le bon ordre** pour que le système fonctionne.

---

## 🎯 ORDRE OBLIGATOIRE

### **1️⃣ CRÉER UN COMPTE ADMIN** (Premier)
**Page** : http://localhost:3000/register

```
Email:     admin@intech.com
Mot de passe: votre-mot-de-passe
Prénom:    Admin
Nom:       Système
Rôle:      ADMIN ⭐
```

**Pourquoi en premier ?** Vous avez besoin d'un compte Admin pour accéder aux autres pages.

---

### **2️⃣ CRÉER DES CATÉGORIES**
**Page** : `/category`

**Exemples** :
- Électronique
- Vêtements
- Alimentation
- Maison & Jardin

**Pourquoi ?** Les produits ont besoin d'une catégorie.

---

### **3️⃣ CRÉER DES BOUTIQUES**
**Page** : `/boutiques` → `Nouvelle Boutique`

**Exemple** :
```
Nom:       Intech Gabon
Adresse:   Libreville, Gabon
Téléphone: +241 01 XX XX XX
Email:     intech@gabon.com
```

**Pourquoi ?** Les utilisateurs (caissières, livreurs) et les affectations ont besoin d'une boutique.

---

### **4️⃣ CRÉER DES PRODUITS DANS LE DÉPÔT**
**Page** : `/warehouse/products/new`

**Exemple** :
```
Nom:       iPhone 15 Pro
Catégorie: Électronique (sélectionner)
Unité:     Pièce
Prix:      500,000 FCFA
Stock:     50
```

**Pourquoi ?** Les affectations et commandes ont besoin de produits.

---

### **5️⃣ CRÉER DES UTILISATEURS**
**Page** : `/users` → `Nouvel Utilisateur`

#### **A. Créer une CAISSIÈRE**
```
Email:     promesse@gmail.com
Mot de passe: votre-mot-de-passe
Prénom:    Promesse
Nom:       Ethy
Rôle:      CAISSIERE_BOUTIQUE
Boutique:  Intech Gabon (sélectionner)
```

#### **B. Créer un LIVREUR**
```
Email:     jade@gmail.com
Mot de passe: votre-mot-de-passe
Prénom:    Jade
Nom:       Ethy
Rôle:      LIVREUR
Boutique:  Intech Gabon (sélectionner)
Permis:    A123456
Véhicule:  MOTO
Plaque:    GA-1234-XX
```

**Pourquoi ?** Pour tester les différents rôles et créer des commandes.

---

### **6️⃣ CRÉER DES AFFECTATIONS** (Optionnel)
**Page** : `/warehouse/assignments`

**But** : Affecter des produits du Grand Dépôt vers une boutique

**Exemple** :
```
Produit:   iPhone 15 Pro (sélectionner)
Boutique:  Intech Gabon (sélectionner)
Quantité:  10
Assigné à: Admin (vous)
```

**Pourquoi ?** Pour que la boutique ait du stock pour créer des commandes.

---

### **7️⃣ CRÉER DES COMMANDES** (Pour tester)
**Page** : `/deliveries`

**Exemple** :
```
Client:    Nouveau client
Boutique:  Intech Gabon
Livreur:   Jade (sélectionner)
Produits:  iPhone 15 Pro x1
```

**Pourquoi ?** Pour tester le workflow complet (commande → livraison → paiement → clôture).

---

## 📊 RÉSUMÉ VISUEL

```
1. 👤 ADMIN
   ↓
2. 📂 CATÉGORIES
   ↓
3. 🏪 BOUTIQUES
   ↓
4. 📦 PRODUITS (Grand Dépôt)
   ↓
5. 👥 UTILISATEURS (Caissières, Livreurs)
   ↓
6. 📋 AFFECTATIONS (Dépôt → Boutique)
   ↓
7. 🛒 COMMANDES (Pour tester)
```

---

## ⚠️ ERREURS COURANTES

### **Erreur : "Produit non trouvé"**
❌ **Cause** : Vous essayez de créer une affectation mais il n'y a pas de produits dans le dépôt.

✅ **Solution** : Créez d'abord des produits dans `/warehouse/products/new`

---

### **Erreur : "Boutique non trouvée"**
❌ **Cause** : Vous essayez de créer une affectation ou un utilisateur mais il n'y a pas de boutiques.

✅ **Solution** : Créez d'abord une boutique dans `/boutiques`

---

### **Erreur : "Utilisateur non trouvé"**
❌ **Cause** : Vous essayez de créer une affectation mais l'utilisateur n'existe pas.

✅ **Solution** : Créez d'abord des utilisateurs dans `/users`

---

### **Erreur : "Stock insuffisant"**
❌ **Cause** : Le produit n'a pas assez de stock dans le dépôt pour l'affectation.

✅ **Solution** : 
1. Allez dans `/warehouse`
2. Cliquez sur le produit
3. Augmentez le stock

---

## 🚀 CONFIGURATION MINIMALE POUR TESTER

Pour tester rapidement le système, créez :

```
✅ 1 Admin
✅ 1 Catégorie (ex: Électronique)
✅ 1 Boutique (ex: Intech Gabon)
✅ 2-3 Produits (ex: iPhone, Samsung, Laptop)
✅ 1 Caissière (Promesse)
✅ 1 Livreur (Jade)
```

**Temps estimé** : 5-10 minutes

Ensuite, vous pouvez :
- Créer des affectations (Dépôt → Boutique)
- Créer des commandes
- Tester le workflow complet

---

## 📖 PAGES IMPORTANTES

| Page | URL | But |
|------|-----|-----|
| **Inscription** | `/register` | Créer le premier Admin |
| **Catégories** | `/category` | Gérer les catégories |
| **Boutiques** | `/boutiques` | Gérer les boutiques |
| **Produits Dépôt** | `/warehouse/products/new` | Créer des produits |
| **Utilisateurs** | `/users` | Créer des utilisateurs |
| **Affectations** | `/warehouse/assignments` | Affecter stock |
| **Commandes** | `/deliveries` | Créer des commandes |

---

## 💡 CONSEIL

**Sauvegardez votre configuration !**

Une fois que vous avez créé vos données de test, vous pouvez les garder pour ne pas avoir à tout recréer à chaque fois.

---

## ✅ CHECKLIST AVANT DE TESTER

Avant de créer une affectation, vérifiez :

- [ ] J'ai créé au moins 1 catégorie
- [ ] J'ai créé au moins 1 boutique
- [ ] J'ai créé au moins 1 produit dans le Grand Dépôt
- [ ] Le produit a du stock (> 0)
- [ ] J'ai créé au moins 1 utilisateur

**Si toutes les cases sont cochées, vous pouvez créer des affectations ! ✅**

---

**Suivez cet ordre et tout fonctionnera ! 🎉**

