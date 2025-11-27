# 🤖 API WhatsApp Bot - Documentation Complète

## 📋 Vue d'ensemble

Cette API permet à votre bot WhatsApp d'envoyer des commandes automatiquement vers votre système de gestion de stock.

---

## 🔌 Endpoint Principal

### **Créer une commande WhatsApp**

**URL:** `POST https://votre-domaine.com/api/whatsapp/post_whatsapp`

**OU en local:** `POST http://localhost:3000/api/whatsapp/post_whatsapp`

---

## 🔐 Authentification

**Header requis:**
```
X-WhatsApp-API-Key: whatsapp-bot-key-2024
```

⚠️ **Important:** Changez cette clé en production dans votre fichier `.env.local`:
```env
WHATSAPP_API_KEY=votre-cle-securisee-aleatoire
```

---

## 📝 Paramètres (JSON)

| Paramètre | Type | Obligatoire | Description | Exemple |
|-----------|------|-------------|-------------|---------|
| `contact_person_name` | string | ✅ Oui | Nom complet du client | "Jean Dupont" |
| `phone` | string | ✅ Oui | Numéro du client | "+237690123456" |
| `address` | string | ✅ Oui | Adresse de livraison | "Station Bessieux, Douala" |
| `boutique_phone` | string | ✅ Oui | Numéro WhatsApp de la boutique | "+237691234567" |
| `products` | array | ✅ Oui | Liste des produits | Voir ci-dessous |
| `notes` | string | ❌ Non | Notes sur la commande | "Livraison urgente" |
| `whatsapp_message_id` | string | ❌ Non | ID du message WhatsApp | "wamid_xxxxx" |

### Structure d'un produit dans `products`:

```json
{
  "name": "Coca Cola",
  "quantity": 10,
  "price": 500
}
```

| Champ | Type | Obligatoire | Description |
|-------|------|-------------|-------------|
| `name` | string | ✅ Oui | Nom du produit (recherche flexible) |
| `quantity` | number | ✅ Oui | Quantité commandée |
| `price` | number | ❌ Non | Prix unitaire (utilise le prix BD si non fourni) |

---

## 📤 Exemple de Requête

### **cURL**

```bash
curl -X POST http://localhost:3000/api/whatsapp/post_whatsapp \
  -H "Content-Type: application/json" \
  -H "X-WhatsApp-API-Key: whatsapp-bot-key-2024" \
  -d '{
    "contact_person_name": "Jean Dupont",
    "phone": "+237690123456",
    "address": "Station Bessieux, Douala",
    "boutique_phone": "+237691234567",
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
    "notes": "Livraison urgente"
  }'
```

### **PHP**

```php
<?php
$curl = curl_init();

curl_setopt_array($curl, array(
  CURLOPT_URL => 'http://localhost:3000/api/whatsapp/post_whatsapp',
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_ENCODING => '',
  CURLOPT_MAXREDIRS => 10,
  CURLOPT_TIMEOUT => 0,
  CURLOPT_FOLLOWLOCATION => true,
  CURLOPT_HTTP_VERSION => CURL_HTTP_VERSION_1_1,
  CURLOPT_CUSTOMREQUEST => 'POST',
  CURLOPT_POSTFIELDS => json_encode([
    'contact_person_name' => 'Jean Dupont',
    'phone' => '+237690123456',
    'address' => 'Station Bessieux, Douala',
    'boutique_phone' => '+237691234567',
    'products' => [
      [
        'name' => 'Coca Cola',
        'quantity' => 10,
        'price' => 500
      ],
      [
        'name' => 'Fanta',
        'quantity' => 5,
        'price' => 500
      ]
    ],
    'notes' => 'Livraison urgente'
  ]),
  CURLOPT_HTTPHEADER => array(
    'Content-Type: application/json',
    'X-WhatsApp-API-Key: whatsapp-bot-key-2024'
  ),
));

$response = curl_exec($curl);
$httpCode = curl_getinfo($curl, CURLINFO_HTTP_CODE);

curl_close($curl);

$result = json_decode($response, true);

if ($httpCode === 201 && $result['success']) {
    echo "✅ Commande créée: " . $result['data']['order_number'] . "\n";
    echo "Montant total: " . $result['data']['total_amount'] . " FCFA\n";
} else {
    echo "❌ Erreur: " . $result['message'] . "\n";
}
?>
```

### **Python**

```python
import requests
import json

url = "http://localhost:3000/api/whatsapp/post_whatsapp"

headers = {
    "Content-Type": "application/json",
    "X-WhatsApp-API-Key": "whatsapp-bot-key-2024"
}

data = {
    "contact_person_name": "Jean Dupont",
    "phone": "+237690123456",
    "address": "Station Bessieux, Douala",
    "boutique_phone": "+237691234567",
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
    "notes": "Livraison urgente"
}

response = requests.post(url, json=data, headers=headers)
result = response.json()

if response.status_code == 201 and result.get('success'):
    print(f"✅ Commande créée: {result['data']['order_number']}")
    print(f"Montant total: {result['data']['total_amount']} FCFA")
else:
    print(f"❌ Erreur: {result.get('message')}")
```

### **Node.js / JavaScript**

```javascript
const fetch = require('node-fetch');

async function createWhatsAppOrder() {
  const url = 'http://localhost:3000/api/whatsapp/post_whatsapp';
  
  const data = {
    contact_person_name: 'Jean Dupont',
    phone: '+237690123456',
    address: 'Station Bessieux, Douala',
    boutique_phone: '+237691234567',
    products: [
      {
        name: 'Coca Cola',
        quantity: 10,
        price: 500
      },
      {
        name: 'Fanta',
        quantity: 5,
        price: 500
      }
    ],
    notes: 'Livraison urgente'
  };
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-WhatsApp-API-Key': 'whatsapp-bot-key-2024'
      },
      body: JSON.stringify(data)
    });
    
    const result = await response.json();
    
    if (response.ok && result.success) {
      console.log('✅ Commande créée:', result.data.order_number);
      console.log('Montant total:', result.data.total_amount, 'FCFA');
      return result;
    } else {
      console.error('❌ Erreur:', result.message);
      return null;
    }
  } catch (error) {
    console.error('❌ Erreur réseau:', error);
    return null;
  }
}

createWhatsAppOrder();
```

---

## ✅ Réponse Succès (201)

```json
{
  "success": true,
  "message": "Commande créée avec succès",
  "data": {
    "order_id": "674d6e2a9f1234567890abcd",
    "order_number": "WA-1730289456789-ABC123",
    "status": "REQUESTED",
    "total_amount": 7500,
    "currency": "FCFA",
    "client": {
      "name": "Jean Dupont",
      "phone": "+237690123456",
      "address": "Station Bessieux, Douala"
    },
    "boutique": {
      "id": "674d6e2a9f1234567890abcd",
      "name": "Boutique Centrale",
      "phone": "+237691234567"
    },
    "items": [
      {
        "product_name": "Coca Cola",
        "quantity": 10,
        "unit_price": 500,
        "total_price": 5000
      },
      {
        "product_name": "Fanta",
        "quantity": 5,
        "unit_price": 500,
        "total_price": 2500
      }
    ],
    "created_at": "2024-10-29T10:30:56.789Z"
  }
}
```

---

## ❌ Réponses d'Erreur

### **401 - Authentification requise**

```json
{
  "success": false,
  "error": "Authentification WhatsApp requise",
  "message": "Veuillez fournir une clé API valide dans le header X-WhatsApp-API-Key"
}
```

### **400 - Paramètres manquants**

```json
{
  "success": false,
  "error": "Paramètres manquants",
  "message": "contact_person_name, phone et address sont obligatoires",
  "missing_fields": {
    "contact_person_name": false,
    "phone": true,
    "address": false
  }
}
```

### **404 - Boutique non trouvée**

```json
{
  "success": false,
  "error": "Boutique non trouvée",
  "message": "Aucune boutique trouvée avec le numéro WhatsApp: +237691234567",
  "help": "Vérifiez que la boutique existe et que son numéro WhatsApp est correctement configuré"
}
```

### **400 - Stock insuffisant**

```json
{
  "success": false,
  "error": "Stock insuffisant",
  "message": "Stock insuffisant pour le produit \"Coca Cola\". Disponible: 5, Demandé: 10",
  "product": {
    "name": "Coca Cola",
    "available": 5,
    "requested": 10
  }
}
```

### **400 - Aucun produit valide**

```json
{
  "success": false,
  "error": "Aucun produit valide",
  "message": "Aucun des produits spécifiés n'a été trouvé dans la base de données",
  "not_found_products": ["Produit Imaginaire"]
}
```

### **500 - Erreur serveur**

```json
{
  "success": false,
  "error": "Erreur serveur",
  "message": "Une erreur s'est produite lors de la création de la commande",
  "details": "Error message details"
}
```

---

## 🧪 Test de l'API

### **Obtenir la documentation**

```bash
curl http://localhost:3000/api/whatsapp/post_whatsapp
```

Cette requête GET retourne la documentation JSON de l'endpoint.

### **Tester avec des données d'exemple**

Créez un fichier `test-whatsapp-bot.js`:

```javascript
const fetch = require('node-fetch');

async function testWhatsAppBot() {
  const response = await fetch('http://localhost:3000/api/whatsapp/post_whatsapp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-WhatsApp-API-Key': 'whatsapp-bot-key-2024'
    },
    body: JSON.stringify({
      contact_person_name: 'Test Client',
      phone: '+237690000001',
      address: 'Test Address, Douala',
      boutique_phone: '+237691234567',
      products: [
        { name: 'Coca Cola', quantity: 5, price: 500 }
      ],
      notes: 'Test depuis bot WhatsApp'
    })
  });
  
  const result = await response.json();
  console.log(JSON.stringify(result, null, 2));
}

testWhatsAppBot();
```

Exécutez:
```bash
node test-whatsapp-bot.js
```

---

## 🔄 Flux de Traitement

1. **Réception de la requête** - Validation de l'authentification
2. **Validation des paramètres** - Vérification des champs obligatoires
3. **Recherche/Création du client** - Trouve le client ou le crée
4. **Recherche de la boutique** - Trouve la boutique par son numéro WhatsApp
5. **Traitement des produits** - Recherche les produits et vérifie le stock
6. **Création de la commande** - Génère un numéro unique et crée la commande
7. **Création des articles** - Ajoute les produits à la commande
8. **Historique** - Crée l'entrée d'historique
9. **Réponse** - Retourne les détails de la commande créée

---

## 📊 Fonctionnalités

✅ **Création automatique de clients** - Si le client n'existe pas, il est créé automatiquement  
✅ **Recherche flexible de produits** - Recherche par nom (insensible à la casse)  
✅ **Vérification du stock** - Vérifie la disponibilité avant de créer la commande  
✅ **Gestion des erreurs détaillée** - Messages d'erreur clairs et exploitables  
✅ **Traçabilité** - Chaque commande a un numéro unique et un historique  
✅ **Support multi-produits** - Une commande peut contenir plusieurs produits  

---

## 🛠️ Configuration Requise

### **Base de données MongoDB**

Collections requises:
- `clients` - Informations des clients
- `boutiques` - Boutiques avec champ `boutiquePhone`
- `warehouseProducts` - Produits en stock
- `orders` - Commandes
- `orderItems` - Articles des commandes
- `orderStatusHistories` - Historique des statuts

### **Variables d'environnement**

```env
DATABASE_URL=mongodb://localhost:27017/intech-stock?directConnection=true
WHATSAPP_API_KEY=whatsapp-bot-key-2024
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

---

## 📞 Support

Pour toute question ou problème:
1. Vérifiez que MongoDB est démarré
2. Vérifiez les logs du serveur
3. Testez avec l'endpoint GET pour voir la documentation
4. Vérifiez que les boutiques ont un champ `boutiquePhone`

---

## 🔒 Sécurité en Production

1. **Changez la clé API** dans `.env.local`
2. **Utilisez HTTPS** pour les requêtes
3. **Limitez les requêtes** (rate limiting)
4. **Validez les données** côté bot avant envoi
5. **Logs** - Surveillez les tentatives d'accès non autorisées

---

## 📝 Changelog

### Version 1.0.0 (2024-10-29)
- ✨ Endpoint initial `/api/whatsapp/post_whatsapp`
- ✨ Création automatique de clients
- ✨ Vérification de stock
- ✨ Support multi-produits
- ✨ Gestion d'erreurs complète

