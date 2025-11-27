# 🤖 Intégration Bot WhatsApp - Documentation

## 📋 Vue d'ensemble

Ce document explique comment intégrer un bot WhatsApp avec votre système de gestion de stock pour créer automatiquement des commandes depuis des groupes WhatsApp.

## 🔌 Endpoints API pour WhatsApp

### 1. Créer une commande WhatsApp (Pour Bots)

**Endpoint:** `POST /api/whatsapp/orders`

**Authentification:** 
- Header: `X-WhatsApp-API-Key: whatsapp-bot-key-2024`
- Ou: `Authorization: Bearer whatsapp-bot-token-2024`

**Body:**
```json
{
  "clientPhone": "+237690123456",
  "boutiquePhone": "+237691234567",
  "products": [
    {
      "name": "Coca Cola",
      "quantity": 10,
      "price": 500
    },
    {
      "name": "Fanta",
      "quantity": 5,
      "price": 500
    }
  ],
  "notes": "Commande urgente",
  "deliveryAddress": "123 Rue de la Paix, Douala",
  "whatsappMessageId": "wamid_xxxxx"
}
```

**Réponse Succès (201):**
```json
{
  "_id": "674d6e2a9f1234567890abcd",
  "orderNumber": "WA-1730289456789-ABC123",
  "status": "REQUESTED",
  "totalAmount": 7500,
  "client": {
    "_id": "674d6e2a9f1234567890abcd",
    "firstName": "Jean",
    "lastName": "Dupont",
    "phone": "+237690123456"
  },
  "boutique": {
    "_id": "674d6e2a9f1234567890abcd",
    "name": "Boutique Centrale",
    "boutiquePhone": "+237691234567"
  },
  "items": [
    {
      "warehouseProductId": "674d6e2a9f1234567890abcd",
      "quantity": 10,
      "unitPrice": 500,
      "totalPrice": 5000
    }
  ],
  "createdAt": "2024-10-29T10:30:56.789Z"
}
```

### 2. Récupérer les commandes WhatsApp

**Endpoint:** `GET /api/orders?source=WHATSAPP`

**Paramètres:**
- `source=WHATSAPP` - Filtrer uniquement les commandes WhatsApp
- `status` - Filtrer par statut (REQUESTED, CONFIRMED, etc.)
- `page` - Numéro de page (défaut: 1)
- `limit` - Nombre de résultats (défaut: 50)

## 🔧 Configuration

### Variables d'environnement

Ajoutez dans votre fichier `.env.local`:

```env
# Clé API WhatsApp pour l'authentification du bot
WHATSAPP_API_KEY=whatsapp-bot-key-2024

# URL de base de votre application
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

### Sécurité

⚠️ **Important:** Changez la clé API en production !

```env
# Production
WHATSAPP_API_KEY=votre-cle-securisee-aleatoire-ici
```

## 🤖 Intégration avec votre Bot

### Exemple Node.js (avec whatsapp-web.js)

```javascript
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const client = new Client({
    authStrategy: new LocalAuth()
});

const WHATSAPP_API_KEY = 'whatsapp-bot-key-2024';
const API_URL = 'http://localhost:3000/api/whatsapp/orders';

client.on('qr', (qr) => {
    qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
    console.log('✅ Bot WhatsApp prêt !');
});

// Écouter les messages dans un groupe spécifique
client.on('message', async (message) => {
    const chat = await message.getChat();
    
    // Vérifier si c'est un groupe
    if (chat.isGroup) {
        const messageText = message.body;
        
        // Détecter une commande (exemple simple)
        if (messageText.toLowerCase().startsWith('commande:')) {
            await handleOrder(message);
        }
    }
});

async function handleOrder(message) {
    try {
        // Parser le message WhatsApp
        const orderData = parseWhatsAppMessage(message.body);
        
        // Envoyer à l'API
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-WhatsApp-API-Key': WHATSAPP_API_KEY
            },
            body: JSON.stringify(orderData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            // Confirmer au client
            await message.reply(
                `✅ Commande enregistrée !\n` +
                `📋 Numéro: ${result.orderNumber}\n` +
                `💰 Montant: ${result.totalAmount} FCFA\n` +
                `📍 Boutique: ${result.boutique.name}`
            );
        } else {
            await message.reply(`❌ Erreur: ${result.error}`);
        }
    } catch (error) {
        console.error('Erreur:', error);
        await message.reply('❌ Erreur lors du traitement de la commande');
    }
}

function parseWhatsAppMessage(messageText) {
    // Exemple de parsing simple
    // Format attendu:
    // COMMANDE:
    // Client: +237690123456
    // Boutique: +237691234567
    // Produits:
    // - Coca Cola x 10 @ 500
    // - Fanta x 5 @ 500
    // Adresse: Douala
    
    const lines = messageText.split('\n');
    const orderData = {
        clientPhone: '',
        boutiquePhone: '',
        products: [],
        deliveryAddress: '',
        notes: '',
        whatsappMessageId: message.id._serialized
    };
    
    // Logique de parsing personnalisée ici...
    
    return orderData;
}

client.initialize();
```

### Exemple Python (avec yagmail ou requests)

```python
import requests
import json

WHATSAPP_API_KEY = 'whatsapp-bot-key-2024'
API_URL = 'http://localhost:3000/api/whatsapp/orders'

def create_whatsapp_order(client_phone, boutique_phone, products, address, notes=''):
    """
    Créer une commande WhatsApp via l'API
    """
    order_data = {
        'clientPhone': client_phone,
        'boutiquePhone': boutique_phone,
        'products': products,
        'deliveryAddress': address,
        'notes': notes,
        'whatsappMessageId': f'python_bot_{int(time.time())}'
    }
    
    headers = {
        'Content-Type': 'application/json',
        'X-WhatsApp-API-Key': WHATSAPP_API_KEY
    }
    
    response = requests.post(API_URL, json=order_data, headers=headers)
    
    if response.status_code == 201:
        result = response.json()
        print(f"✅ Commande créée: {result['orderNumber']}")
        return result
    else:
        print(f"❌ Erreur: {response.json()}")
        return None

# Exemple d'utilisation
products = [
    {'name': 'Coca Cola', 'quantity': 10, 'price': 500},
    {'name': 'Fanta', 'quantity': 5, 'price': 500}
]

order = create_whatsapp_order(
    client_phone='+237690123456',
    boutique_phone='+237691234567',
    products=products,
    address='Douala, Cameroun',
    notes='Livraison urgente'
)
```

## 📱 Format des Messages WhatsApp

### Format Recommandé

```
🛒 NOUVELLE COMMANDE

Client: Jean Dupont
Téléphone: +237690123456
Boutique: +237691234567

Produits:
- Coca Cola x 10 @ 500 FCFA
- Fanta x 5 @ 500 FCFA
- Eau Minérale x 20 @ 300 FCFA

Adresse: Bépanda, Douala
Notes: Appeler avant livraison
```

### Parser ce format

```javascript
function parseOrderMessage(text) {
    const phoneRegex = /\+237\d{9}/g;
    const phones = text.match(phoneRegex);
    
    const productRegex = /- (.+?) x (\d+) @ (\d+)/g;
    const products = [];
    let match;
    
    while ((match = productRegex.exec(text)) !== null) {
        products.push({
            name: match[1].trim(),
            quantity: parseInt(match[2]),
            price: parseInt(match[3])
        });
    }
    
    const addressMatch = text.match(/Adresse: (.+)/);
    const notesMatch = text.match(/Notes: (.+)/);
    
    return {
        clientPhone: phones[0],
        boutiquePhone: phones[1],
        products: products,
        deliveryAddress: addressMatch ? addressMatch[1].trim() : '',
        notes: notesMatch ? notesMatch[1].trim() : ''
    };
}
```

## 🔍 Recherche de Produits

Si vous avez besoin de rechercher des produits avant de créer la commande:

**Endpoint:** `GET /api/whatsapp/products/search?q=coca`

## 👥 Recherche/Création de Clients

**Endpoint:** `POST /api/whatsapp/clients/search`

```json
{
  "phone": "+237690123456",
  "firstName": "Jean",
  "lastName": "Dupont"
}
```

## 🏪 Recherche de Boutiques

**Endpoint:** `GET /api/whatsapp/boutiques/search?phone=+237691234567`

## 🧪 Tests

### Lancer les tests

```bash
node test-whatsapp-order.js
```

### Test manuel avec curl

```bash
curl -X POST http://localhost:3000/api/whatsapp/orders \
  -H "Content-Type: application/json" \
  -H "X-WhatsApp-API-Key: whatsapp-bot-key-2024" \
  -d '{
    "clientPhone": "+237690123456",
    "boutiquePhone": "+237691234567",
    "products": [
      {"name": "Coca Cola", "quantity": 10, "price": 500}
    ],
    "deliveryAddress": "Douala"
  }'
```

## 📊 Statuts des Commandes

| Statut | Description |
|--------|-------------|
| `REQUESTED` | Commande créée, en attente de confirmation |
| `CONFIRMED` | Commande confirmée par la boutique |
| `PREPARING` | Commande en préparation |
| `READY` | Commande prête pour livraison |
| `PICKED_UP` | Commande récupérée par le livreur |
| `IN_DELIVERY` | En cours de livraison |
| `DELIVERED` | Livrée au client |
| `PAID` | Paiement reçu |
| `CLOSED` | Commande clôturée |
| `CANCELLED` | Commande annulée |

## 🚨 Gestion des Erreurs

### Erreurs Courantes

| Code | Erreur | Solution |
|------|--------|----------|
| 401 | Authentification requise | Vérifier la clé API |
| 400 | Données manquantes | Vérifier les champs obligatoires |
| 404 | Boutique/Produit introuvable | Vérifier les numéros/noms |
| 500 | Erreur serveur | Vérifier les logs serveur |

## 📝 Logs

Les logs du serveur montreront:
```
📱 Création commande WhatsApp: { clientPhone: '+237690123456', ... }
✅ Commande WhatsApp créée: WA-1730289456789-ABC123
```

## 🔄 Webhook (Optionnel)

Pour recevoir des notifications sur les changements de statut:

```javascript
// Configurer un webhook dans votre bot
app.post('/webhook/order-status', async (req, res) => {
    const { orderNumber, status, clientPhone } = req.body;
    
    // Envoyer un message WhatsApp au client
    await sendWhatsAppMessage(
        clientPhone,
        `📦 Votre commande ${orderNumber} est maintenant: ${status}`
    );
    
    res.json({ success: true });
});
```

## 🎯 Conseils de Production

1. **Sécurité**: Changez les clés API
2. **Rate Limiting**: Limitez les requêtes par IP/clé
3. **Monitoring**: Surveillez les erreurs avec Sentry
4. **Validation**: Validez strictement les données entrantes
5. **Logs**: Gardez des logs détaillés des commandes WhatsApp
6. **Backup**: Sauvegardez les messages WhatsApp originaux

## 📞 Support

Pour toute question sur l'intégration WhatsApp:
- Consultez les logs: `/api/whatsapp/*`
- Testez avec: `node test-whatsapp-order.js`
- Vérifiez MongoDB: Collection `orders` avec `source: 'WHATSAPP'`

