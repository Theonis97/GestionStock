# 🔐 GUIDE DE CONFIGURATION WHATSAPP API

## 📋 Variables d'environnement requises

Ajoutez ces variables à votre fichier `.env` :

```bash
# Clé API pour l'authentification des bots WhatsApp
WHATSAPP_API_KEY=whatsapp-bot-key-2024

# URL de base pour les appels internes
NEXT_PUBLIC_BASE_URL=http://localhost:3000

# Token JWT secret (déjà existant)
JWT_SECRET=your-secret-key

# Configuration MongoDB (déjà existant)
MONGODB_URI=mongodb://localhost:27017
```

## 🔑 Authentification WhatsApp

### Méthode 1 : Clé API (Recommandée)
```bash
curl -X POST http://localhost:3000/api/whatsapp/orders \
  -H "Content-Type: application/json" \
  -H "X-WhatsApp-API-Key: whatsapp-bot-key-2024" \
  -d '{
    "clientPhone": "237123456789",
    "boutiquePhone": "237987654321",
    "products": [
      {"name": "Coca", "quantity": 2, "price": "10000f"}
    ]
  }'
```

### Méthode 2 : Token Bearer
```bash
curl -X POST http://localhost:3000/api/whatsapp/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer whatsapp-bot-token-2024" \
  -d '{
    "clientPhone": "237123456789",
    "boutiquePhone": "237987654321",
    "products": [
      {"name": "Coca", "quantity": 2, "price": "10000f"}
    ]
  }'
```

## 🚀 Endpoints WhatsApp publics

### 1. Parser un message
```bash
POST /api/whatsapp/parse-message
Headers: X-WhatsApp-API-Key: whatsapp-bot-key-2024
Body: {"message": "Coca 2 10000f\nPizza 1 15000"}
```

### 2. Rechercher des produits
```bash
GET /api/whatsapp/products/search?query=coca&limit=10
Headers: X-WhatsApp-API-Key: whatsapp-bot-key-2024
```

### 3. Rechercher un client
```bash
GET /api/whatsapp/clients/search?phone=237123456789
Headers: X-WhatsApp-API-Key: whatsapp-bot-key-2024
```

### 4. Créer un client
```bash
POST /api/whatsapp/clients/search
Headers: X-WhatsApp-API-Key: whatsapp-bot-key-2024
Body: {"phone": "237123456789", "firstName": "Jean", "lastName": "Dupont"}
```

### 5. Rechercher une boutique
```bash
GET /api/whatsapp/boutiques/search?phone=237987654321
Headers: X-WhatsApp-API-Key: whatsapp-bot-key-2024
```

### 6. Créer une commande
```bash
POST /api/whatsapp/orders
Headers: X-WhatsApp-API-Key: whatsapp-bot-key-2024
Body: {
  "clientPhone": "237123456789",
  "boutiquePhone": "237987654321",
  "products": [
    {"name": "Coca", "quantity": 2, "price": "10000f"},
    {"name": "Pizza", "quantity": 1, "price": 15000}
  ],
  "notes": "Commande WhatsApp",
  "deliveryAddress": "123 Rue de la Paix"
}
```

## 🔒 Sécurité

- ✅ Tous les endpoints WhatsApp nécessitent une authentification
- ✅ Les clés API sont vérifiées à chaque requête
- ✅ Les données sont validées avant traitement
- ✅ Les logs sont automatiques pour le debug
- ✅ Les erreurs sont gérées proprement

## 🧪 Test des endpoints

```bash
# Test simple
node test-whatsapp-endpoints-simple.js

# Test complet avec authentification
node test-whatsapp-features.js
```

## 📱 Intégration Bot WhatsApp

Votre bot WhatsApp peut maintenant :

1. **Parser les messages** → `/api/whatsapp/parse-message`
2. **Vérifier les produits** → `/api/whatsapp/products/search`
3. **Trouver/créer les clients** → `/api/whatsapp/clients/search`
4. **Trouver les boutiques** → `/api/whatsapp/boutiques/search`
5. **Créer les commandes** → `/api/whatsapp/orders`

**Tous les endpoints sont maintenant publics pour les bots WhatsApp avec authentification par clé API !** 🎯
