# Configuration Complète du Bot WhatsApp

## 📋 Informations de votre API

- **URL API**: `http://localhost:3000/api/whatsapp/orders`
- **Méthode**: POST
- **Authentification**: Header `X-WhatsApp-API-Key: whatsapp-bot-key-2024`
- **Boutique WhatsApp**: `+24176402930` (madame solde)

---

## 🔧 Code à ajouter dans votre bot

### Configuration de base

```javascript
// Variables de configuration
const API_URL = 'http://votre-serveur:3000/api/whatsapp/orders';
const API_KEY = 'whatsapp-bot-key-2024';
const BOUTIQUE_PHONE = '+24176402930'; // Votre boutique
```

### Fonction pour créer une commande

```javascript
async function creerCommandeWhatsApp(messageContent, senderPhone) {
  try {
    // 1. Parser le message pour extraire les produits
    const produits = parserMessage(messageContent);
    
    if (!produits || produits.length === 0) {
      return { success: false, message: 'Aucun produit détecté dans le message' };
    }
    
    // 2. Préparer les données
    const commandeData = {
      clientPhone: senderPhone,
      boutiquePhone: BOUTIQUE_PHONE,
      products: produits,
      notes: `Commande depuis WhatsApp`,
      whatsappMessageId: messageId,
      deliveryAddress: 'Adresse à préciser'
    };
    
    // 3. Appeler l'API
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-WhatsApp-API-Key': API_KEY
      },
      body: JSON.stringify(commandeData)
    });
    
    if (!response.ok) {
      const error = await response.json();
      console.error('Erreur API:', error);
      return { success: false, message: error.error || 'Erreur API' };
    }
    
    const result = await response.json();
    return { 
      success: true, 
      orderNumber: result.orderNumber,
      totalAmount: result.totalAmount
    };
    
  } catch (error) {
    console.error('Erreur:', error);
    return { success: false, message: 'Erreur lors de la création de la commande' };
  }
}
```

### Exemple de parser de message

```javascript
function parserMessage(message) {
  const produits = [];
  
  // Exemple de format attendu: "2x Riz 5000f, 5x Huile 3000f"
  const lignes = message.split(',');
  
  for (const ligne of lignes) {
    // Regex pour capturer: quantité x nom prix
    const match = ligne.trim().match(/(\d+)x?\s*(.+?)\s+(\d+)\w*/i);
    
    if (match) {
      const quantity = parseInt(match[1]);
      const name = match[2].trim();
      const price = parseInt(match[3]);
      
      produits.push({
        name: name,
        quantity: quantity,
        price: price
      });
    }
  }
  
  return produits;
}
```

### Exemple d'intégration complète avec WhatsApp Web.js

```javascript
const { Client, MessageMedia } = require('whatsapp-web.js');
const client = new Client();

client.on('message_create', async message => {
  const chat = await message.getChat();
  
  // Vérifier si c'est un groupe et si c'est votre boutique
  if (chat.isGroup && chat.id._serialized.includes(BOUTIQUE_PHONE.replace('+', ''))) {
    const messageText = message.body.toLowerCase();
    
    // Détecter si c'est une commande
    if (messageText.includes('commande') || messageText.match(/\d+x/i)) {
      const senderPhone = message.from;
      const result = await creerCommandeWhatsApp(message.body, senderPhone);
      
      if (result.success) {
        // Répondre dans le groupe
        await message.reply(
          `✅ Commande enregistrée!\n\n` +
          `📋 Numéro: ${result.orderNumber}\n` +
          `💰 Montant total: ${result.totalAmount.toLocaleString()} FCFA\n\n` +
          `Votre commande sera traitée sous peu.`
        );
      } else {
        await message.reply(`❌ ${result.message}`);
      }
    }
  }
});

client.initialize();
```

---

## 📱 Format de message attendu

Les messages dans le groupe WhatsApp doivent suivre ce format :

```
2x Riz 5000f
5x Huile 3000f
3x Sucre 2000f
```

Ou sur une seule ligne :
```
2x Riz 5000f, 5x Huile 3000f, 3x Sucre 2000f
```

---

## 🧪 Test de l'API

### Test avec cURL

```bash
curl -X POST http://localhost:3000/api/whatsapp/orders \
  -H "Content-Type: application/json" \
  -H "X-WhatsApp-API-Key: whatsapp-bot-key-2024" \
  -d '{
    "clientPhone": "+24121234567",
    "boutiquePhone": "+24176402930",
    "products": [
      {
        "name": "Riz",
        "quantity": 2,
        "price": 5000
      },
      {
        "name": "Huile",
        "quantity": 1,
        "price": 3000
      }
    ],
    "notes": "Test commande",
    "deliveryAddress": "Adresse test"
  }'
```

### Test avec Node.js

```javascript
const fetch = require('node-fetch');

async function test() {
  const response = await fetch('http://localhost:3000/api/whatsapp/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-WhatsApp-API-Key': 'whatsapp-bot-key-2024'
    },
    body: JSON.stringify({
      clientPhone: '+24121234567',
      boutiquePhone: '+24176402930',
      products: [
        { name: 'Riz', quantity: 2, price: 5000 },
        { name: 'Huile', quantity: 1, price: 3000 }
      ],
      notes: 'Test',
      deliveryAddress: 'Adresse test'
    })
  });
  
  const data = await response.json();
  console.log('Résultat:', data);
}

test();
```

---

## ✅ Checklist de vérification

- [ ] Bot connecté à WhatsApp
- [ ] Bot rejoint le groupe de la boutique
- [ ] Fonction de détection de commande active
- [ ] API accessible depuis le bot (vérifier l'URL)
- [ ] Clé API correcte
- [ ] Numéro boutique correct (`+24176402930`)
- [ ] Format des produits dans les messages respecté
- [ ] Test manuel de l'API réussi
- [ ] Commande créée dans MongoDB vérifiée
- [ ] Commande visible dans `/deliveries`

---

## 🐛 Dépannage

### Problème : API retourne 401

**Cause**: Clé API incorrecte ou manquante

**Solution**: Vérifier que le header `X-WhatsApp-API-Key` contient `whatsapp-bot-key-2024`

### Problème : Boutique non trouvée

**Cause**: Numéro WhatsApp de la boutique incorrect

**Solution**: Vérifier dans MongoDB :
```javascript
db.boutiques.find({ boutiquePhone: '+24176402930' })
```

### Problème : Produit non trouvé

**Cause**: Nom du produit dans la commande ne correspond pas exactement à celui en base

**Solution**: Vérifier les noms des produits :
```javascript
db.warehouseProducts.find({}, { name: 1 })
```

### Problème : Stock insuffisant

**Cause**: Stock du produit insuffisant

**Solution**: Réapprovisionner le produit

---

## 📊 Vérification dans MongoDB

Vérifier que les commandes sont bien créées :

```javascript
// Commandes WhatsApp
db.orders.find({ source: 'WHATSAPP' })

// Détails d'une commande
db.orders.findOne({ orderNumber: 'WA-...' })

// Articles de commande
db.orderItems.find({ orderId: ObjectId('...') })
```

---

## 🔗 Endpoints API utiles

1. **Créer une commande**: `POST /api/whatsapp/orders`
2. **Rechercher des produits**: `POST /api/whatsapp/products/search`
3. **Rechercher un client**: `POST /api/whatsapp/clients/search`
4. **Rechercher une boutique**: `POST /api/whatsapp/boutiques/search`
5. **Parser un message**: `POST /api/whatsapp/parse-message`

---

## 📞 Support

Si vous rencontrez des problèmes :

1. Vérifiez les logs du bot
2. Vérifiez les logs du serveur Next.js
3. Testez l'API manuellement avec Postman ou cURL
4. Vérifiez la base de données MongoDB
5. Assurez-vous que le serveur Next.js est démarré

---

## 🎯 Résumé

1. **Votre application** : ✅ Configurée et fonctionnelle
2. **Votre API** : ✅ Prête à recevoir les commandes
3. **Votre boutique** : ✅ Numéro WhatsApp configuré (`+24176402930`)
4. **Votre bot** : ⚠️ Doit être configuré pour appeler l'API

**Action requise** : Configurer le bot pour appeler `POST http://votre-serveur:3000/api/whatsapp/orders` quand une commande est détectée dans le groupe WhatsApp.
