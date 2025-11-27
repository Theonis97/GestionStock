# 🧪 Guide de Test Complet - Fonctionnalités WhatsApp

## 🎯 **Objectif :**
Tester toutes les fonctionnalités WhatsApp intégrées dans votre application de stock.

---

## 📋 **ÉTAPE 1 : Vérifier l'état actuel**

### **1.1 Test de l'API des commandes WhatsApp**
```bash
curl -s "http://localhost:3000/api/orders?source=WHATSAPP"
```

### **1.2 Test des endpoints WhatsApp publics**
```bash
curl -H "X-WhatsApp-API-Key: whatsapp-bot-key-2024" "http://localhost:3000/api/whatsapp/orders"
```

---

## 📱 **ÉTAPE 2 : Test de création d'une commande WhatsApp**

### **2.1 Créer un fichier de test**
```json
{
  "clientPhone": "+237123456789",
  "boutiquePhone": "+237987654321",
  "products": [
    {
      "name": "Test Product",
      "quantity": 2,
      "price": 5000
    }
  ],
  "totalAmount": 10000,
  "deliveryAddress": "Adresse de test",
  "whatsappMessageId": "test_msg_123"
}
```

### **2.2 Envoyer la commande**
```bash
curl -X POST -H "Content-Type: application/json" -H "X-WhatsApp-API-Key: whatsapp-bot-key-2024" -d @test-order.json "http://localhost:3000/api/whatsapp/orders"
```

---

## 🖥️ **ÉTAPE 3 : Test des interfaces utilisateur**

### **3.1 Dashboard Caissière**
- **URL :** `http://localhost:3000/`
- **Connexion :** `admin@intech.com` / `admin123`
- **Vérifier :**
  - ✅ Section "📱 Commandes WhatsApp" visible
  - ✅ Statistiques WhatsApp (Total, En attente, Terminées)
  - ✅ Commandes récentes affichées
  - ✅ Bouton "📱 WhatsApp" dans les actions rapides

### **3.2 Page des Livraisons**
- **URL :** `http://localhost:3000/deliveries`
- **Vérifier :**
  - ✅ Filtres par source (Toutes, WhatsApp, Normales)
  - ✅ Commandes WhatsApp avec icône 📱
  - ✅ Distinction visuelle des commandes WhatsApp
  - ✅ Actualisation automatique (30s)

### **3.3 Page WhatsApp Spécialisée**
- **URL :** `http://localhost:3000/whatsapp-orders`
- **Vérifier :**
  - ✅ Affichage dédié aux commandes WhatsApp
  - ✅ Filtres par statut
  - ✅ Détails complets des commandes
  - ✅ Interface spécialisée

---

## 🔄 **ÉTAPE 4 : Test de l'actualisation automatique**

### **4.1 Créer une nouvelle commande**
```bash
# Modifier le fichier test-order.json avec un nouveau messageId
# Puis envoyer la commande
curl -X POST -H "Content-Type: application/json" -H "X-WhatsApp-API-Key: whatsapp-bot-key-2024" -d @test-order.json "http://localhost:3000/api/whatsapp/orders"
```

### **4.2 Vérifier l'actualisation**
- Ouvrir le dashboard caissière
- Attendre 30 secondes
- Vérifier que la nouvelle commande apparaît automatiquement

---

## 🎨 **ÉTAPE 5 : Test des différents rôles**

### **5.1 Admin**
- **Connexion :** `admin@intech.com` / `admin123`
- **Vérifier :** Accès à toutes les fonctionnalités WhatsApp

### **5.2 Caissière**
- **Créer un utilisateur caissière** si nécessaire
- **Vérifier :** Dashboard avec statistiques WhatsApp

### **5.3 Livreur**
- **Créer un utilisateur livreur** si nécessaire
- **Vérifier :** Commandes assignées incluent les WhatsApp

---

## 📊 **ÉTAPE 6 : Test des statistiques**

### **6.1 Vérifier les compteurs**
- Total des commandes WhatsApp
- Commandes en attente
- Commandes terminées
- Valeur totale des ventes WhatsApp

### **6.2 Vérifier les filtres**
- Filtre par source (WhatsApp vs Normal)
- Filtre par statut
- Filtre par boutique

---

## 🚀 **ÉTAPE 7 : Test de performance**

### **7.1 Test de charge**
- Créer plusieurs commandes WhatsApp rapidement
- Vérifier que l'interface reste responsive
- Vérifier l'actualisation automatique

### **7.2 Test de données**
- Vérifier la persistance des données
- Vérifier la cohérence des statistiques
- Vérifier les relations entre entités

---

## ✅ **CHECKLIST DE VALIDATION**

### **API Endpoints**
- [ ] `/api/orders?source=WHATSAPP` fonctionne
- [ ] `/api/whatsapp/orders` fonctionne
- [ ] `/api/whatsapp/clients/search` fonctionne
- [ ] `/api/whatsapp/products/search` fonctionne
- [ ] `/api/whatsapp/boutiques/search` fonctionne

### **Interface Utilisateur**
- [ ] Dashboard caissière affiche les statistiques WhatsApp
- [ ] Page `/deliveries` affiche les filtres WhatsApp
- [ ] Page `/whatsapp-orders` fonctionne
- [ ] Actualisation automatique fonctionne
- [ ] Distinction visuelle des commandes WhatsApp

### **Fonctionnalités**
- [ ] Création de commandes WhatsApp
- [ ] Affichage des commandes existantes
- [ ] Filtrage par source et statut
- [ ] Statistiques en temps réel
- [ ] Gestion des différents rôles

---

## 🎉 **RÉSULTAT ATTENDU**

Après tous ces tests, vous devriez avoir :
- ✅ Système WhatsApp complètement fonctionnel
- ✅ Interfaces utilisateur opérationnelles
- ✅ Actualisation automatique active
- ✅ Gestion des rôles appropriée
- ✅ Statistiques en temps réel

**Votre application de stock avec intégration WhatsApp est prête !** 🚀
