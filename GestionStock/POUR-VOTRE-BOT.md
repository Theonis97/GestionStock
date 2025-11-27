# 📱 DOCUMENT POUR VOTRE DÉVELOPPEUR DE BOT

## 🎯 Fichier Principal à Donner

**→ `API-DOCUMENTATION-BOT.md`** ⭐

Ce fichier contient TOUT ce dont votre développeur a besoin.

---

## 📋 Informations Rapides

### URL de l'API

```
Production: https://votre-domaine.com/api/whatsapp/post_whatsapp
Test Local: http://localhost:3000/api/whatsapp/post_whatsapp
```

### Authentification

```
Header: X-WhatsApp-API-Key
Valeur: whatsapp-bot-key-2024
```

⚠️ **Changez cette clé en production !**

### Boutiques Disponibles

```
1. madame solde
   Numéro: +24176402930
   
2. Boutique Test  
   Numéro: +225070000002
```

---

## 📤 Format d'Envoi

Votre bot doit envoyer un POST avec ce JSON :

```json
{
  "contact_person_name": "Jean Dupont",
  "phone": "+237690123456",
  "address": "Akwa, Douala",
  "boutique_phone": "+24176402930",
  "products": [
    {
      "name": "Coca Cola",
      "quantity": 10,
      "price": 500
    }
  ],
  "notes": "Livraison urgente"
}
```

---

## ✅ Exemple PHP Simple

```php
<?php
$url = 'https://votre-domaine.com/api/whatsapp/post_whatsapp';

$data = [
    'contact_person_name' => 'Jean Dupont',
    'phone' => '+237690123456',
    'address' => 'Akwa, Douala',
    'boutique_phone' => '+24176402930',
    'products' => [
        ['name' => 'Coca Cola', 'quantity' => 10, 'price' => 500]
    ],
    'notes' => 'Livraison urgente'
];

$curl = curl_init();
curl_setopt_array($curl, [
    CURLOPT_URL => $url,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => json_encode($data),
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'X-WhatsApp-API-Key: whatsapp-bot-key-2024'
    ],
]);

$response = curl_exec($curl);
curl_close($curl);

$result = json_decode($response, true);

if ($result['success']) {
    echo "✅ Commande: " . $result['data']['order_number'];
} else {
    echo "❌ Erreur: " . $result['message'];
}
?>
```

---

## 📥 Réponse Attendue

### Succès (201)

```json
{
  "success": true,
  "data": {
    "order_number": "WA-1730289456789-ABC123",
    "total_amount": 5000,
    "client": {
      "name": "Jean Dupont",
      "phone": "+237690123456"
    }
  }
}
```

### Erreur

```json
{
  "success": false,
  "error": "...",
  "message": "Description de l'erreur"
}
```

---

## ✨ Ce que l'API Fait Automatiquement

✅ Crée le client s'il n'existe pas  
✅ Vérifie le stock avant de créer la commande  
✅ Cherche les produits (insensible à la casse)  
✅ Génère un numéro de commande unique  
✅ Met la commande dans l'application web  

---

## 📞 En Cas de Problème

| Erreur | Solution |
|--------|----------|
| "Boutique non trouvée" | Vérifiez le numéro : `+24176402930` |
| "Produit non trouvé" | Vérifiez le nom du produit |
| "Authentification requise" | Vérifiez le header `X-WhatsApp-API-Key` |

---

## 📚 Documentation Complète

Pour plus de détails, voir : **`API-DOCUMENTATION-BOT.md`**

---

**C'est tout ! Donnez ce document + API-DOCUMENTATION-BOT.md à votre développeur de bot.**

