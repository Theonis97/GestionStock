# 🔥 GUIDE DE RÉINITIALISATION DES DONNÉES

## ⚠️ ATTENTION

Ce script permet de **supprimer** des données de la base MongoDB. Utilisez-le avec précaution !

---

## 🚀 COMMENT UTILISER LE SCRIPT

### **Étape 1 : Ouvrir le terminal**

Dans le terminal, tapez :

```bash
node reset-donnees.js
```

---

### **Étape 2 : Confirmer l'opération**

Le script vous demandera de taper **"OUI"** pour confirmer :

```
⚠️  ATTENTION ! Cette action va supprimer des données.
Tapez 'OUI' pour confirmer : OUI
```

---

### **Étape 3 : Choisir ce que vous voulez supprimer**

Le script vous proposera **6 options** :

```
📋 Que voulez-vous réinitialiser ?

1. Tout supprimer (commandes, paiements, clôtures, clients)
2. Supprimer seulement les commandes
3. Supprimer commandes + clôtures
4. Supprimer commandes + clôtures + remettre soldes à 0
5. TOUT supprimer (y compris utilisateurs et boutiques) ⚠️ DANGER ⚠️
6. Annuler

Votre choix (1-6) : 
```

---

## 📋 DESCRIPTION DES OPTIONS

### **Option 1 : Tout supprimer (RECOMMANDÉE pour reset complet)**
```
✅ Supprime : Commandes
✅ Supprime : Paiements
✅ Supprime : Clôtures
✅ Supprime : Clients
✅ Remet à 0 : Soldes des livreurs

❌ GARDE : Utilisateurs (Promesse, Jade, etc.)
❌ GARDE : Boutiques (Intech, Madame Solde)
❌ GARDE : Produits
```

**Utilisez cette option pour :**
- Repartir à zéro sur les transactions
- Garder vos utilisateurs et boutiques configurés

---

### **Option 2 : Supprimer seulement les commandes**
```
✅ Supprime : Commandes

❌ GARDE : Tout le reste
```

**Utilisez cette option pour :**
- Supprimer uniquement les commandes
- Garder les clôtures et paiements

---

### **Option 3 : Supprimer commandes + clôtures**
```
✅ Supprime : Commandes
✅ Supprime : Clôtures

❌ GARDE : Tout le reste
```

**Utilisez cette option pour :**
- Reset des commandes et clôtures
- Garder les clients et soldes

---

### **Option 4 : Supprimer commandes + clôtures + remettre soldes à 0**
```
✅ Supprime : Commandes
✅ Supprime : Clôtures
✅ Remet à 0 : Soldes des livreurs

❌ GARDE : Tout le reste
```

**Utilisez cette option pour :**
- Reset complet des transactions
- Remettre les soldes des livreurs à 0

---

### **Option 5 : TOUT SUPPRIMER (⚠️ DANGER ⚠️)**
```
✅ Supprime : TOUT !
  - Commandes
  - Paiements
  - Clôtures
  - Clients
  - Utilisateurs
  - Boutiques
  - Produits
  - Affectations
  - Articles de stock
  - Catégories
```

**⚠️ ATTENTION ⚠️**
- Cette option supprime **TOUT**
- Vous devrez **recréer** les utilisateurs et boutiques
- **Utilisez seulement** si vous voulez recommencer complètement

Pour confirmer, vous devrez taper **"DANGER"** :

```
⚠️⚠️⚠️ VOUS ALLEZ TOUT SUPPRIMER ! Tapez 'DANGER' pour confirmer : DANGER
```

---

### **Option 6 : Annuler**
```
❌ Annule l'opération
```

---

## 📖 EXEMPLE D'UTILISATION

### **Scénario : Reset complet des transactions**

```bash
PS C:\Users\HP\Downloads\Intech-Stock> node reset-donnees.js
✅ Connecté à MongoDB

🔥 RÉINITIALISATION DES DONNÉES 🔥
=====================================

⚠️  ATTENTION ! Cette action va supprimer des données.
Tapez 'OUI' pour confirmer : OUI

📋 Que voulez-vous réinitialiser ?

1. Tout supprimer (commandes, paiements, clôtures, clients)
2. Supprimer seulement les commandes
3. Supprimer commandes + clôtures
4. Supprimer commandes + clôtures + remettre soldes à 0
5. TOUT supprimer (y compris utilisateurs et boutiques) ⚠️ DANGER ⚠️
6. Annuler

Votre choix (1-6) : 1

🔥 Suppression: commandes, paiements, clôtures, clients

✅ 3 commandes supprimées
✅ 0 paiements supprimés
✅ 0 clôtures supprimées
✅ 1 clients supprimés
✅ 1 soldes de livreurs remis à 0

✅ Réinitialisation terminée !
```

---

## 🎯 APRÈS LA RÉINITIALISATION

### **Si vous avez choisi l'option 1, 2, 3 ou 4 :**
1. ✅ Vos utilisateurs existent toujours (Promesse, Jade, etc.)
2. ✅ Vos boutiques existent toujours (Intech, Madame Solde)
3. ✅ Vous pouvez vous reconnecter immédiatement
4. ✅ Créez de nouvelles commandes pour tester

### **Si vous avez choisi l'option 5 (TOUT SUPPRIMER) :**
1. ❌ Tout a été supprimé
2. ⚠️ Vous devez recréer :
   - Les utilisateurs (Admin, Caissière, Livreurs)
   - Les boutiques (Intech, Madame Solde)
   - Les produits
3. ⚠️ Vous devrez reconfigurer tout le système

---

## 💡 RECOMMANDATIONS

### **Pour un reset rapide (RECOMMANDÉ) :**
```bash
Option 1 : Tout supprimer (commandes, paiements, clôtures, clients)
```

Vous gardez vos utilisateurs et boutiques, mais toutes les transactions sont effacées.

### **Pour un reset partiel :**
```bash
Option 4 : Supprimer commandes + clôtures + remettre soldes à 0
```

Vous gardez les clients et utilisateurs.

### **Pour un reset complet (si vous voulez tout recommencer) :**
```bash
Option 5 : TOUT supprimer
```

⚠️ **Utilisez seulement si nécessaire** car vous devrez tout reconfigurer !

---

## 🔄 APRÈS LE RESET

1. **Redémarrez le serveur** :
   ```bash
   npm run dev
   ```

2. **Rafraîchissez le navigateur** : `F5`

3. **Vérifiez que les données sont bien effacées** :
   - Connectez-vous en tant que caissière
   - Vérifiez que le dashboard est vide
   - Créez de nouvelles commandes pour tester

---

## 📞 EN CAS DE PROBLÈME

Si vous avez supprimé des données par erreur :

1. **Vous avez une sauvegarde** ? Restaurez-la.
2. **Vous n'avez pas de sauvegarde** ? Recréez les données nécessaires :
   - Utilisateurs : Via `/users/new`
   - Boutiques : Via `/boutiques/new`
   - Commandes : Via l'interface

---

## ✅ RÉSUMÉ

| Option | Supprime | Garde | Recommandé pour |
|--------|----------|-------|-----------------|
| **1** | Commandes, Paiements, Clôtures, Clients, Soldes | Utilisateurs, Boutiques, Produits | **Reset complet des transactions** ✅ |
| **2** | Commandes | Tout le reste | Reset léger |
| **3** | Commandes, Clôtures | Tout le reste | Reset moyen |
| **4** | Commandes, Clôtures, Soldes | Utilisateurs, Boutiques, Clients | Reset avancé |
| **5** | **TOUT** | Rien | **Recommencer à zéro** ⚠️ |
| **6** | Rien | Tout | Annuler |

---

**Utilisez ce script avec précaution ! 🔥**

