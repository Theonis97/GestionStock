# 📱 API WhatsApp - Résumé Rapide

## Endpoint

```
POST https://votre-domaine.com/api/whatsapp/post_whatsapp
Content-Type: application/json
X-WhatsApp-API-Key: whatsapp-bot-key-2024
```

## Paramètres

| Paramètre | Type | Requis | Exemple |
|-----------|------|--------|---------|
| `contact_person_name` | string | ✅ | "Jean Dupont" |
| `phone` | string | ✅ | "+237690123456" |
| `address` | string | ✅ | "Akwa, Douala" |
| `boutique_phone` | string | ✅ | "+24176402930" |
| `products` | array | ✅ | Voir ci-dessous |
| `notes` | string | ❌ | "Livraison urgente" |

### Format `products`
```json
[
  {
    "name": "Coca Cola",
    "quantity": 10,
    "price": 500
  }
]
```

## Exemple PHP

```php
<?php
$curl = curl_init();

curl_setopt_array($curl, array(
  CURLOPT_URL => 'https://votre-domaine.com/api/whatsapp/post_whatsapp',
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_CUSTOMREQUEST => 'POST',
  CURLOPT_POSTFIELDS => json_encode([
    'contact_person_name' => 'Jean Dupont',
    'phone' => '+237690123456',
    'address' => 'Akwa, Douala',
    'boutique_phone' => '+24176402930',
    'products' => [
      ['name' => 'Coca Cola', 'quantity' => 10, 'price' => 500]
    ],
    'notes' => 'Livraison urgente'
  ]),
  CURLOPT_HTTPHEADER => array(
    'Content-Type: application/json',
    'X-WhatsApp-API-Key: whatsapp-bot-key-2024'
  ),
));

$response = curl_exec($curl);
curl_close($curl);
echo $response;
?>
```

## Réponse Succès (201)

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

## Réponse Erreur

```json
{
  "success": false,
  "error": "Erreur...",
  "message": "Description de l'erreur"
}
```

## Notes

- ✅ Créé automatiquement le client s'il n'existe pas
- ✅ Vérifie le stock avant de créer la commande
- ✅ Recherche flexible des produits (insensible à la casse)
- ⚠️ Le `boutique_phone` doit exister en base de données
- ⚠️ Format international requis pour les numéros : `+237...`

## Configuration Production

`.env` :
```
WHATSAPP_API_KEY=votre-cle-securisee-ici
```

---

**Pour la documentation complète:** Voir `API-DOCUMENTATION-BOT.md`

