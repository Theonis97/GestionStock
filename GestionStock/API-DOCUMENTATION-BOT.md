# 📱 API D'ENVOI DE COMMANDE DEPUIS WHATSAPP

## 🔌 Endpoint

**URL:** `https://votre-domaine.com/api/whatsapp/post_whatsapp`  
**Méthode:** `POST`  
**Content-Type:** `application/json`

---

## 🔐 Authentification

**Header requis:**
```
X-WhatsApp-API-Key: whatsapp-bot-key-2024
```

⚠️ **En production, changez cette clé dans votre fichier `.env`**

---

## 📋 Paramètres

| Paramètre | Type | Obligatoire | Description | Exemple |
|-----------|------|-------------|-------------|---------|
| `contact_person_name` | string | ✅ Oui | Nom complet du client | "Jean Dupont" |
| `phone` | string | ✅ Oui | Numéro de téléphone du client | "+237690123456" |
| `address` | string | ✅ Oui | Adresse de livraison | "Station Bessieux, Douala" |
| `boutique_phone` | string | ✅ Oui | Numéro WhatsApp de la boutique | "+24176402930" |
| `products` | array | ✅ Oui | Liste des produits commandés | Voir structure ci-dessous |
| `notes` | string | ❌ Non | Notes sur la commande | "Livraison urgente" |
| `whatsapp_message_id` | string | ❌ Non | ID du message WhatsApp | "wamid_xxxxx" |

### Structure de `products`

Chaque produit dans le tableau `products` doit contenir :

| Champ | Type | Obligatoire | Description | Exemple |
|-------|------|-------------|-------------|---------|
| `name` | string | ✅ Oui | Nom du produit | "Coca Cola" |
| `quantity` | number | ✅ Oui | Quantité commandée | 10 |
| `price` | number | ❌ Non | Prix unitaire (FCFA) | 500 |

---

## 📤 Exemple de Requête

### Format JSON

```json
{
  "contact_person_name": "Jean Dupont",
  "phone": "+237690123456",
  "address": "Station Bessieux, Douala",
  "boutique_phone": "+24176402930",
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
  "notes": "Livraison urgente",
  "whatsapp_message_id": "wamid_123456789"
}
```

---

## 💻 Exemples d'Utilisation

### **PHP (avec cURL)**

```php
<?php
$curl = curl_init();

curl_setopt_array($curl, array(
  CURLOPT_URL => 'https://votre-domaine.com/api/whatsapp/post_whatsapp',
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
    'boutique_phone' => '+24176402930',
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
    echo "Montant: " . $result['data']['total_amount'] . " FCFA\n";
} else {
    echo "❌ Erreur: " . $result['message'] . "\n";
}
?>
```

### **Python**

```python
import requests
import json

url = "https://votre-domaine.com/api/whatsapp/post_whatsapp"

headers = {
    "Content-Type": "application/json",
    "X-WhatsApp-API-Key": "whatsapp-bot-key-2024"
}

data = {
    "contact_person_name": "Jean Dupont",
    "phone": "+237690123456",
    "address": "Station Bessieux, Douala",
    "boutique_phone": "+24176402930",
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
    print(f"Montant: {result['data']['total_amount']} FCFA")
else:
    print(f"❌ Erreur: {result.get('message')}")
```

### **Node.js / JavaScript**

```javascript
const fetch = require('node-fetch');

async function createOrder() {
  const url = 'https://votre-domaine.com/api/whatsapp/post_whatsapp';
  
  const data = {
    contact_person_name: 'Jean Dupont',
    phone: '+237690123456',
    address: 'Station Bessieux, Douala',
    boutique_phone: '+24176402930',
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
    console.log('Montant:', result.data.total_amount, 'FCFA');
  } else {
    console.error('❌ Erreur:', result.message);
  }
}

createOrder();
```

### **cURL (Terminal)**

```bash
curl -X POST https://votre-domaine.com/api/whatsapp/post_whatsapp \
  -H "Content-Type: application/json" \
  -H "X-WhatsApp-API-Key: whatsapp-bot-key-2024" \
  -d '{
    "contact_person_name": "Jean Dupont",
    "phone": "+237690123456",
    "address": "Station Bessieux, Douala",
    "boutique_phone": "+24176402930",
    "products": [
      {
        "name": "Coca Cola",
        "quantity": 10,
        "price": 500
      }
    ],
    "notes": "Livraison urgente"
  }'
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
      "name": "madame solde",
      "phone": "+24176402930"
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

### **401 - Authentification Invalide**

```json
{
  "success": false,
  "error": "Authentification WhatsApp requise",
  "message": "Veuillez fournir une clé API valide dans le header X-WhatsApp-API-Key"
}
```

### **400 - Paramètres Manquants**

```json
{
  "success": false,
  "error": "Paramètres manquants",
  "message": "contact_person_name, phone et address sont obligatoires"
}
```

### **404 - Boutique Non Trouvée**

```json
{
  "success": false,
  "error": "Boutique non trouvée",
  "message": "Aucune boutique trouvée avec le numéro WhatsApp: +24176402930"
}
```

### **400 - Produit Non Trouvé**

```json
{
  "success": false,
  "error": "Aucun produit valide",
  "message": "Aucun des produits spécifiés n'a été trouvé dans la base de données",
  "not_found_products": ["Produit XYZ"]
}
```

### **400 - Stock Insuffisant**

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

### **500 - Erreur Serveur**

```json
{
  "success": false,
  "error": "Erreur serveur",
  "message": "Une erreur s'est produite lors de la création de la commande"
}
```

---

## 📝 Notes Importantes

### Numéros de Téléphone

- Format international requis : `+237690123456`
- Le `boutique_phone` doit correspondre exactement au numéro configuré dans la boutique

### Noms des Produits

- La recherche de produits est **insensible à la casse**
- Exemples acceptés : "coca cola", "Coca Cola", "COCA COLA"
- Le nom doit correspondre (au moins partiellement) au nom en base de données

### Prix des Produits

- Si le prix n'est pas fourni, le prix de la base de données sera utilisé
- Le prix fourni dans la requête a la priorité

### Création Automatique de Clients

- Si le client n'existe pas (basé sur le numéro de téléphone), il sera créé automatiquement
- Le client sera associé à toutes ses futures commandes

---

## 🔒 Configuration

### En Production

1. **Changez la clé API** dans votre fichier `.env` :
```env
WHATSAPP_API_KEY=votre-cle-securisee-complexe-ici
```

2. **Utilisez HTTPS** obligatoirement :
```
https://votre-domaine.com/api/whatsapp/post_whatsapp
```

3. **Configurez les boutiques** avec leurs numéros WhatsApp dans l'application

---

## 🧪 Test de l'API

### Test Simple

```bash
curl -X POST http://localhost:3000/api/whatsapp/post_whatsapp \
  -H "Content-Type: application/json" \
  -H "X-WhatsApp-API-Key: whatsapp-bot-key-2024" \
  -d '{
    "contact_person_name": "Test Client",
    "phone": "+237690000001",
    "address": "Test Address",
    "boutique_phone": "+24176402930",
    "products": [
      {"name": "Coca Cola", "quantity": 1, "price": 500}
    ]
  }'
```

### Obtenir la Documentation

```bash
curl http://localhost:3000/api/whatsapp/post_whatsapp
```

Cette requête GET retourne la documentation JSON complète de l'endpoint.

---

## 📞 Support Technique

En cas de problème :

1. Vérifiez que la clé API est correcte
2. Vérifiez que le numéro de boutique existe dans la base de données
3. Vérifiez que les produits existent avec le bon nom
4. Vérifiez les logs du serveur pour plus de détails

---

## 🎯 Flux de Traitement

1. **Réception** - L'API reçoit la requête et vérifie l'authentification
2. **Validation** - Vérification de tous les paramètres obligatoires
3. **Client** - Recherche ou création automatique du client
4. **Boutique** - Recherche de la boutique par son numéro WhatsApp
5. **Produits** - Recherche des produits et vérification du stock
6. **Commande** - Création de la commande avec un numéro unique
7. **Items** - Ajout des articles à la commande
8. **Réponse** - Retour des détails de la commande créée

---

## ✨ Exemple Complet d'Intégration

```php
<?php
// Configuration
define('API_URL', 'https://votre-domaine.com/api/whatsapp/post_whatsapp');
define('API_KEY', 'whatsapp-bot-key-2024');
define('BOUTIQUE_PHONE', '+24176402930');

function createWhatsAppOrder($clientName, $clientPhone, $address, $products, $notes = '') {
    $data = [
        'contact_person_name' => $clientName,
        'phone' => $clientPhone,
        'address' => $address,
        'boutique_phone' => BOUTIQUE_PHONE,
        'products' => $products,
        'notes' => $notes,
        'whatsapp_message_id' => 'wa_' . time()
    ];
    
    $curl = curl_init();
    
    curl_setopt_array($curl, [
        CURLOPT_URL => API_URL,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($data),
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            'X-WhatsApp-API-Key: ' . API_KEY
        ],
    ]);
    
    $response = curl_exec($curl);
    $httpCode = curl_getinfo($curl, CURLINFO_HTTP_CODE);
    curl_close($curl);
    
    $result = json_decode($response, true);
    
    return [
        'success' => $httpCode === 201 && $result['success'],
        'data' => $result
    ];
}

// Utilisation
$result = createWhatsAppOrder(
    'Jean Dupont',
    '+237690123456',
    'Akwa, Douala',
    [
        ['name' => 'Coca Cola', 'quantity' => 10, 'price' => 500],
        ['name' => 'Fanta', 'quantity' => 5, 'price' => 500]
    ],
    'Livraison urgente'
);

if ($result['success']) {
    echo "✅ Commande créée: " . $result['data']['data']['order_number'];
} else {
    echo "❌ Erreur: " . $result['data']['message'];
}
?>
```

---

**Version:** 1.0.0  
**Dernière mise à jour:** 29 Octobre 2024  
**Contact:** Équipe Technique Intech-Stock

