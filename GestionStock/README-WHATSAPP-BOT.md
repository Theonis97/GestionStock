# 🤖 Intégration WhatsApp Bot - README

## 📁 Fichiers Créés

Voici tous les fichiers qui ont été créés pour l'intégration WhatsApp :

### 📄 Documentation pour le Bot (À donner à votre développeur)

1. **`API-DOCUMENTATION-BOT.md`** ⭐ **PRINCIPAL**
   - Documentation complète de l'API
   - Exemples en PHP, Python, JavaScript, cURL
   - Format des réponses et gestion d'erreurs
   - **→ C'est le fichier à donner à votre développeur de bot !**

2. **`API-WHATSAPP-RESUME.md`**
   - Résumé en une page
   - Format rapide et concis

3. **`DOCUMENTATION-BOT-SIMPLE.txt`**
   - Version texte simple (pour impression)
   - Format console/terminal friendly

### 📚 Documentation Technique

4. **`WHATSAPP-BOT-API.md`**
   - Documentation technique complète
   - Détails sur tous les endpoints WhatsApp

5. **`GUIDE-INSTALLATION-BOT-WHATSAPP.md`**
   - Guide complet pour installer un bot WhatsApp
   - Configuration et monitoring

6. **`INTEGRATION-WHATSAPP-COMPLETE.md`**
   - Vue d'ensemble de toute l'intégration
   - Checklist avant production
   - Dépannage

### 🔧 Code Backend

7. **`app/api/whatsapp/post_whatsapp/route.ts`**
   - L'endpoint API principal
   - Traite les commandes depuis le bot WhatsApp

8. **`app/api/whatsapp/orders/route.ts`**
   - Endpoint alternatif avec plus de détails

### 🧪 Scripts de Test

9. **`test-final-whatsapp.js`**
   - Test complet avec 4 commandes
   - Simule des commandes réelles

10. **`test-whatsapp-order.js`**
    - Tests avancés
    - Validation complète

11. **`test-simple.js`**
    - Test basique rapide

### 🔍 Scripts Utilitaires

12. **`check-boutique.js`**
    - Vérifie la configuration des boutiques
    - Liste les numéros WhatsApp disponibles

13. **`check-orders.js`**
    - Vérifie les commandes en base de données

14. **`check-mongodb-client.js`**
    - Test de connexion MongoDB

### 💡 Exemple de Bot (Optionnel)

15. **`whatsapp-bot-example.js`**
    - Exemple complet d'un bot WhatsApp
    - Si vous voulez créer votre propre bot

---

## 🚀 Pour Démarrer

### Étape 1: Configuration

Vérifiez votre fichier `.env` ou `.env.local` :

```env
DATABASE_URL=mongodb://localhost:27017/intech-stock?directConnection=true
WHATSAPP_API_KEY=whatsapp-bot-key-2024
NEXT_PUBLIC_BASE_URL=https://votre-domaine.com
```

### Étape 2: Vérifier les Boutiques

```bash
node check-boutique.js
```

Assurez-vous que vos boutiques ont un champ `boutiquePhone`.

### Étape 3: Tester l'API

```bash
node test-final-whatsapp.js
```

### Étape 4: Donner la Documentation

Donnez le fichier **`API-DOCUMENTATION-BOT.md`** à votre développeur de bot.

---

## 📋 Informations à Communiquer à Votre Développeur

```
┌─────────────────────────────────────────────────────────┐
│        INFORMATIONS POUR LE DÉVELOPPEUR DE BOT         │
└─────────────────────────────────────────────────────────┘

URL API Production:
https://votre-domaine.com/api/whatsapp/post_whatsapp

URL API Test (local):
http://localhost:3000/api/whatsapp/post_whatsapp

Clé API:
whatsapp-bot-key-2024
⚠️ À changer en production !

Boutiques disponibles:
- madame solde: +24176402930
- Boutique Test: +225070000002

Documentation:
Voir fichier: API-DOCUMENTATION-BOT.md
```

---

## 📱 Format des Commandes

Votre bot doit envoyer les commandes dans ce format JSON :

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

**Headers requis:**
```
Content-Type: application/json
X-WhatsApp-API-Key: whatsapp-bot-key-2024
```

---

## ✅ Checklist Avant Production

- [ ] Changez `WHATSAPP_API_KEY` en production
- [ ] Configurez HTTPS sur votre domaine
- [ ] Testez l'API: `node test-final-whatsapp.js`
- [ ] Vérifiez les boutiques: `node check-boutique.js`
- [ ] Donnez `API-DOCUMENTATION-BOT.md` au développeur
- [ ] Testez avec des commandes réelles
- [ ] Configurez les notifications dans l'application

---

## 🔄 Flux Complet

```
Groupe WhatsApp
      ↓
   Bot WhatsApp (écoute)
      ↓
   Parse le message
      ↓
   POST /api/whatsapp/post_whatsapp
      ↓
   API traite la commande
      ↓
   Commande créée en base
      ↓
   Réponse au bot
      ↓
   Bot confirme dans WhatsApp
      ↓
   Admin voit dans l'application web
```

---

## 🧪 Tests

### Test Rapide
```bash
node test-simple.js
```

### Test Complet
```bash
node test-final-whatsapp.js
```

### Test cURL
```bash
curl -X POST http://localhost:3000/api/whatsapp/post_whatsapp \
  -H "Content-Type: application/json" \
  -H "X-WhatsApp-API-Key: whatsapp-bot-key-2024" \
  -d '{"contact_person_name":"Test","phone":"+237690000001","address":"Test","boutique_phone":"+24176402930","products":[{"name":"Coca Cola","quantity":1}]}'
```

---

## 🐛 Dépannage

### Problème: "Boutique non trouvée"
**Solution:** Vérifiez que le `boutiquePhone` existe dans MongoDB
```bash
node check-boutique.js
```

### Problème: "Produit non trouvé"
**Solution:** Vérifiez l'orthographe du nom du produit (recherche insensible à la casse)

### Problème: "Stock insuffisant"
**Solution:** Réapprovisionnez le produit dans l'application web

### Problème: "Authentification requise"
**Solution:** Vérifiez le header `X-WhatsApp-API-Key`

---

## 📊 Monitoring

### Voir les Commandes WhatsApp

Dans votre application web :
1. Accédez à `/deliveries`
2. Filtrez par source: "WHATSAPP"
3. Statut initial: "REQUESTED"

### Logs Serveur

Les logs montreront :
```
📱 [WhatsApp Bot] Nouvelle commande reçue
✅ [WhatsApp Bot] Client créé: +237690123456
✅ [WhatsApp Bot] Boutique trouvée: madame solde
✅ [WhatsApp Bot] Commande créée: WA-1730289456789-ABC123
```

---

## 🔒 Sécurité en Production

### 1. Clé API Forte

Générez une clé aléatoire :
```bash
openssl rand -hex 32
```

Dans `.env` :
```env
WHATSAPP_API_KEY=8f7d6e5c4b3a2190fedcba9876543210abcdef...
```

### 2. HTTPS Obligatoire

```
https://votre-domaine.com/api/whatsapp/post_whatsapp
```

### 3. Rate Limiting (Recommandé)

Limitez les requêtes par IP pour éviter les abus.

---

## 📞 Support

### Documentation Complète

- **`API-DOCUMENTATION-BOT.md`** - Pour le développeur de bot
- **`INTEGRATION-WHATSAPP-COMPLETE.md`** - Vue d'ensemble complète
- **`GUIDE-INSTALLATION-BOT-WHATSAPP.md`** - Installation d'un bot

### Scripts Utiles

```bash
# Vérifier boutiques
node check-boutique.js

# Vérifier commandes
node check-orders.js

# Tester l'API
node test-final-whatsapp.js
```

---

## 🎉 Félicitations !

Votre système de remontée de commandes WhatsApp est prêt !

**Prochaines étapes :**
1. ✅ Donnez `API-DOCUMENTATION-BOT.md` à votre développeur
2. ✅ Testez l'intégration
3. ✅ Déployez en production
4. ✅ Surveillez les commandes

---

**Questions ?** Consultez `INTEGRATION-WHATSAPP-COMPLETE.md` pour plus de détails.

**Version:** 1.0.0  
**Date:** 29 Octobre 2024  
**Équipe:** Intech-Stock

