# 📱 GUIDE D'INTÉGRATION WHATSAPP

## 🎯 Vue d'ensemble

Votre système Intech-Stock est maintenant **100% compatible WhatsApp** ! Voici comment tout s'intègre dans votre application existante.

## 🔄 Intégration dans l'interface utilisateur

### 1. **Formulaire de création de boutique**
- ✅ **Nouveau champ** : "Numéro WhatsApp" (obligatoire)
- ✅ **Localisation** : `/boutiques/new`
- ✅ **Fonctionnalité** : Les nouvelles boutiques auront automatiquement un numéro WhatsApp

### 2. **Navigation mise à jour**
- ✅ **Nouveau menu** : "Commandes WhatsApp" dans la sidebar
- ✅ **Accès** : Admin, Gestionnaire Stock, Gestionnaire Boutique
- ✅ **Configuration** : Page de configuration WhatsApp pour Admin/Gestionnaire Stock

### 3. **Pages ajoutées**
- ✅ **`/whatsapp-orders`** : Visualisation des commandes WhatsApp
- ✅ **`/whatsapp`** : Configuration et test des fonctionnalités WhatsApp

## 🚀 Nouveaux endpoints API

### Recherche et validation
```bash
# Rechercher un produit
GET /api/products/search?query=coca&limit=10

# Rechercher un client par téléphone
GET /api/clients/search?phone=237123456789

# Créer/trouver un client
POST /api/clients/search
{
  "phone": "237123456789",
  "firstName": "Jean",
  "lastName": "Dupont"
}

# Trouver une boutique par WhatsApp
GET /api/boutiques/whatsapp?phone=237987654321
```

### Création de commandes WhatsApp
```bash
# Créer une commande depuis WhatsApp
POST /api/orders/whatsapp
{
  "clientPhone": "237123456789",
  "boutiquePhone": "237987654321",
  "products": [
    { "name": "Coca", "quantity": 2, "price": "10000f" },
    { "name": "Pizza", "quantity": 1, "price": 15000 }
  ],
  "notes": "Commande WhatsApp",
  "whatsappMessageId": "msg_123"
}
```

### Parsing de messages
```bash
# Parser un message WhatsApp
POST /api/whatsapp/parse-message
{
  "message": "Coca 2 10000f\nPizza 1 15000\nPain 3"
}

# Voir les exemples de format
GET /api/whatsapp/parse-message
```

## 💰 Gestion automatique des prix

Le système comprend automatiquement ces formats :
- `"10000f"` → 10000 FCFA
- `"10k"` → 10000 FCFA
- `"1.5m"` → 1500000 FCFA
- `"10000 FCFA"` → 10000 FCFA
- `"10000 CFA"` → 10000 FCFA

## 🔧 Migration des données existantes

### 1. **Exécuter la migration**
```bash
node migrate-boutique-phone.js
```

### 2. **Vérifier les boutiques**
```bash
node check-database-status.js
```

## 📱 Workflow WhatsApp complet

### 1. **Configuration initiale**
1. Créer des boutiques avec numéros WhatsApp
2. Configurer les produits dans le warehouse
3. Tester le parsing avec `/whatsapp`

### 2. **Réception d'une commande WhatsApp**
1. **Bot reçoit** : Message WhatsApp du client
2. **Bot parse** : `POST /api/whatsapp/parse-message`
3. **Bot vérifie** : Produits existent via `/api/products/search`
4. **Bot trouve** : Client via `/api/clients/search`
5. **Bot trouve** : Boutique via `/api/boutiques/whatsapp`
6. **Bot crée** : Commande via `/api/orders/whatsapp`

### 3. **Suivi dans l'interface**
1. **Admin/Gestionnaire** voit la commande dans `/whatsapp-orders`
2. **Statut** : REQUESTED → CONFIRMED → PREPARING → READY → DELIVERED
3. **Notifications** automatiques selon le workflow existant

## 🎯 Exemples d'utilisation

### Message WhatsApp client
```
Coca 2 10000f
Pizza 1 15000
Pain 3
```

### Réponse du bot
```json
{
  "products": [
    { "name": "Coca", "quantity": 2, "price": 10000 },
    { "name": "Pizza", "quantity": 1, "price": 15000 },
    { "name": "Pain", "quantity": 3 }
  ],
  "totalAmount": 35000,
  "hasAllPrices": true
}
```

### Commande créée
```json
{
  "_id": "68fb45e1bd482132df5541d7",
  "orderNumber": "WA-1703123456789-ABC123",
  "status": "REQUESTED",
  "totalAmount": 35000,
  "source": "WHATSAPP",
  "client": { "phone": "237123456789" },
  "boutique": { "boutiquePhone": "237987654321" }
}
```

## 🔍 Monitoring et debug

### 1. **Logs automatiques**
- Tous les endpoints loggent leurs actions
- Recherche de produits : `🔍 Recherche de produits: { query, limit }`
- Création de commande : `📱 Création commande WhatsApp: { clientPhone, boutiquePhone }`

### 2. **Test des fonctionnalités**
```bash
node test-whatsapp-features.js
```

### 3. **Vérification des données**
- Page `/whatsapp-orders` : Voir toutes les commandes WhatsApp
- Page `/whatsapp` : Tester le parsing et voir la configuration

## 🚨 Points d'attention

### 1. **Sécurité**
- ✅ Tous les endpoints nécessitent une authentification
- ✅ Vérification des permissions par rôle
- ✅ Validation des données d'entrée

### 2. **Performance**
- ✅ Recherche de produits limitée (10 par défaut)
- ✅ Index MongoDB sur les champs de recherche
- ✅ Parsing optimisé des prix

### 3. **Compatibilité**
- ✅ Fonctionne avec l'interface existante
- ✅ N'affecte pas les commandes manuelles
- ✅ Utilise les mêmes workflows de statut

## 🎉 Résultat final

Votre système peut maintenant :
- ✅ Recevoir des commandes WhatsApp automatiquement
- ✅ Parser les messages clients intelligemment
- ✅ Créer des commandes avec gestion des prix
- ✅ Suivre les commandes WhatsApp dans l'interface
- ✅ Intégrer parfaitement avec le workflow existant

**Le bot WhatsApp peut maintenant communiquer directement avec votre système Intech-Stock !** 🚀
