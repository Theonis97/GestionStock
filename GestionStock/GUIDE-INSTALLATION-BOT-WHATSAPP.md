# 🤖 Guide d'Installation - Bot WhatsApp

Ce guide vous explique comment configurer un bot WhatsApp qui remonte automatiquement les commandes depuis un groupe WhatsApp vers votre application de gestion de stock.

---

## 📋 Vue d'ensemble

Le bot WhatsApp écoute les messages d'un groupe WhatsApp, détecte les commandes et les envoie automatiquement à votre application web via l'API `/api/whatsapp/post_whatsapp`.

```
Groupe WhatsApp → Bot WhatsApp → API → Application Web → Base de données
```

---

## 🎯 Prérequis

### 1. Serveur/Machine pour le bot

- ✅ Node.js 16+ installé
- ✅ Connexion internet stable
- ✅ WhatsApp personnel (pas WhatsApp Business API pour ce bot)
- ✅ Accès à votre serveur d'application

### 2. Application configurée

- ✅ Application Next.js démarrée
- ✅ MongoDB en cours d'exécution
- ✅ Au moins une boutique créée avec un `boutiquePhone`
- ✅ Des produits en stock

---

## 🚀 Installation du Bot

### Étape 1: Créer un dossier pour le bot

```bash
mkdir whatsapp-bot
cd whatsapp-bot
```

### Étape 2: Initialiser le projet Node.js

```bash
npm init -y
```

### Étape 3: Installer les dépendances

```bash
npm install whatsapp-web.js qrcode-terminal node-fetch
```

### Étape 4: Copier le fichier du bot

Copiez le fichier `whatsapp-bot-example.js` dans votre dossier `whatsapp-bot/`.

```bash
cp ../whatsapp-bot-example.js ./bot.js
```

### Étape 5: Configurer le bot

Ouvrez `bot.js` et modifiez la configuration :

```javascript
const CONFIG = {
  // URL de votre API (changez en production)
  API_URL: 'http://localhost:3000/api/whatsapp/post_whatsapp',
  
  // Clé API (CHANGEZ EN PRODUCTION !)
  API_KEY: 'whatsapp-bot-key-2024',
  
  // ID du groupe WhatsApp (trouvé après premier démarrage)
  GROUP_ID: null,
  
  // Numéro WhatsApp de votre boutique
  BOUTIQUE_PHONE: '+237691234567', // ← CHANGEZ CECI
  
  // Mot-clé pour déclencher une commande
  COMMAND_KEYWORD: 'COMMANDE',
  
  // Mode debug
  DEBUG: true
};
```

### Étape 6: Démarrer le bot

```bash
node bot.js
```

### Étape 7: Scanner le QR Code

1. Un QR code s'affichera dans le terminal
2. Ouvrez WhatsApp sur votre téléphone
3. Allez dans **Paramètres → Appareils connectés → Connecter un appareil**
4. Scannez le QR code

✅ Le bot est maintenant connecté !

### Étape 8: Noter l'ID du groupe

Après connexion, le bot affichera tous vos groupes :

```
📋 3 groupe(s) trouvé(s):
   1. Commandes Clients (ID: 123456789-1234567890@g.us)
   2. Équipe Boutique (ID: 987654321-0987654321@g.us)
   3. Famille (ID: 111222333-4445556667@g.us)
```

Copiez l'ID du groupe que vous voulez surveiller et mettez-le dans la config :

```javascript
GROUP_ID: '123456789-1234567890@g.us',
```

Redémarrez le bot :

```bash
node bot.js
```

---

## 📱 Format des Commandes WhatsApp

### Format Standard

```
COMMANDE
Client: Jean Dupont
Tel: +237690123456
Adresse: Akwa, Douala

Produits:
- Coca Cola x 10
- Fanta x 5
- Sprite x 3

Notes: Livraison urgente
```

### Format avec Prix (optionnel)

```
COMMANDE
Client: Marie Nguele
Tel: +237690111111
Adresse: Bonamoussadi, Douala

Produits:
- Coca Cola x 10 @ 500
- Fanta x 5 @ 500
- Eau minérale x 20 @ 300

Notes: Paiement à la livraison
```

### Champs Obligatoires

| Champ | Format | Exemple |
|-------|--------|---------|
| `COMMANDE` | Mot-clé | COMMANDE (en majuscules) |
| `Client:` | Nom complet | Client: Jean Dupont |
| `Tel:` | Numéro international | Tel: +237690123456 |
| `Adresse:` | Adresse complète | Adresse: Akwa, Douala |
| `Produits:` | Liste avec `-` | - Coca Cola x 10 |

### Champs Optionnels

- `Notes:` - Informations supplémentaires
- Prix dans produits (`@ 500`)

---

## 🧪 Tester le Bot

### Test 1: Vérifier que le bot est connecté

Dans le groupe WhatsApp configuré, envoyez un message quelconque. Vous devriez voir dans les logs du bot :

```
[10:30:25] 📨 Message reçu de Jean Dupont
[10:30:25] ⏭️ Message ignoré (pas de mot-clé COMMANDE)
```

### Test 2: Envoyer une commande test

Dans le groupe, envoyez :

```
COMMANDE
Client: Test Client
Tel: +237690999999
Adresse: Test Address, Douala

Produits:
- Coca Cola x 2

Notes: Test du bot
```

Vous devriez voir :

```
[10:32:15] 📨 Message reçu de Jean Dupont
[10:32:15] 🎯 Message de commande détecté !
[10:32:15] ✅ Message parsé avec succès
[10:32:15] 👤 Client: Test Client (+237690999999)
[10:32:15] 📦 Produits: 1
[10:32:15] 📤 Envoi de la commande à l'API...
[10:32:16] ✅ Commande créée avec succès: WA-1730289456789-ABC123
[10:32:16] ✅ Confirmation envoyée au client
```

Et le bot répondra dans le groupe :

```
✅ Commande enregistrée !

📋 Numéro: WA-1730289456789-ABC123
👤 Client: Test Client
📍 Adresse: Test Address, Douala
🏪 Boutique: Boutique Centrale
💰 Montant total: 1000 FCFA

📦 Articles:
1. Coca Cola x 2 = 1000 FCFA

✨ Votre commande sera traitée dans les plus brefs délais.
```

### Test 3: Vérifier dans l'application

1. Ouvrez votre navigateur
2. Allez sur `http://localhost:3000/deliveries`
3. Vous devriez voir la nouvelle commande avec :
   - Source: WHATSAPP
   - Statut: REQUESTED
   - Client: Test Client

---

## 🔧 Configuration Avancée

### Exécuter le bot en arrière-plan (Linux/Mac)

```bash
# Avec PM2
npm install -g pm2
pm2 start bot.js --name whatsapp-bot
pm2 save
pm2 startup
```

### Exécuter le bot en arrière-plan (Windows)

```powershell
# Avec pm2-windows-service
npm install -g pm2
npm install -g pm2-windows-service
pm2-service-install
pm2 start bot.js --name whatsapp-bot
pm2 save
```

### Logs du bot

```bash
# Voir les logs en temps réel
pm2 logs whatsapp-bot

# Voir les logs des dernières 100 lignes
pm2 logs whatsapp-bot --lines 100
```

### Redémarrer le bot

```bash
pm2 restart whatsapp-bot
```

### Arrêter le bot

```bash
pm2 stop whatsapp-bot
```

---

## 🔒 Sécurité en Production

### 1. Changer la clé API

Dans votre fichier `.env.local` (application):

```env
WHATSAPP_API_KEY=votre-cle-securisee-aleatoire-complexe-ici
```

Dans le bot:

```javascript
API_KEY: 'votre-cle-securisee-aleatoire-complexe-ici',
```

### 2. Utiliser HTTPS

```javascript
API_URL: 'https://votre-domaine.com/api/whatsapp/post_whatsapp',
```

### 3. Limiter à un groupe spécifique

```javascript
GROUP_ID: '123456789-1234567890@g.us',
```

### 4. Logs de sécurité

Gardez les logs pour détecter les abus :

```bash
pm2 logs whatsapp-bot >> /var/log/whatsapp-bot.log
```

---

## 🐛 Dépannage

### Problème: QR Code ne s'affiche pas

**Solution:** Installez les dépendances système :

```bash
# Ubuntu/Debian
sudo apt-get install -y gconf-service libasound2 libatk1.0-0 libc6 libcairo2 libcups2 libdbus-1-3 libexpat1 libfontconfig1 libgcc1 libgconf-2-4 libgdk-pixbuf2.0-0 libglib2.0-0 libgtk-3-0 libnspr4 libpango-1.0-0 libpangocairo-1.0-0 libstdc++6 libx11-6 libx11-xcb1 libxcb1 libxcomposite1 libxcursor1 libxdamage1 libxext6 libxfixes3 libxi6 libxrandr2 libxrender1 libxss1 libxtst6 ca-certificates fonts-liberation libappindicator1 libnss3 lsb-release xdg-utils wget
```

### Problème: "Erreur API: Boutique non trouvée"

**Solution:** Vérifiez que votre boutique a un champ `boutiquePhone` :

1. Ouvrez MongoDB Compass
2. Collection `boutiques`
3. Vérifiez que `boutiquePhone` existe et correspond

### Problème: "Produit non trouvé"

**Solution:** 
- Le nom du produit dans WhatsApp doit correspondre (approximativement) au nom en base
- Vérifiez l'orthographe
- La recherche est insensible à la casse

### Problème: Bot se déconnecte souvent

**Solution:**
- Utilisez un serveur stable (pas votre PC personnel)
- Activez le redémarrage automatique avec PM2
- Vérifiez votre connexion internet

### Problème: Le bot ne répond pas

**Solution:**
1. Vérifiez les logs: `pm2 logs whatsapp-bot`
2. Vérifiez que l'application est démarrée
3. Testez l'API manuellement : `node test-final-whatsapp.js`
4. Vérifiez le GROUP_ID

---

## 📊 Monitoring

### Voir les statistiques

```bash
pm2 monit
```

### Voir le statut

```bash
pm2 status
```

### Voir les métriques

```bash
pm2 describe whatsapp-bot
```

---

## 🎯 Flux Complet

1. **Client écrit dans le groupe WhatsApp** avec le format COMMANDE
2. **Bot détecte le message** et vérifie le mot-clé
3. **Bot parse le message** pour extraire les infos
4. **Bot envoie à l'API** `/api/whatsapp/post_whatsapp`
5. **API crée le client** (s'il n'existe pas)
6. **API trouve la boutique** via `boutiquePhone`
7. **API trouve les produits** et vérifie le stock
8. **API crée la commande** avec statut REQUESTED
9. **API répond au bot** avec les détails
10. **Bot répond dans le groupe** avec confirmation
11. **Admin/Gestionnaire voit la commande** dans l'application web

---

## 💡 Conseils

✅ **Testez d'abord en local** avant de déployer  
✅ **Formez vos clients** au format de commande  
✅ **Créez un message modèle** dans le groupe  
✅ **Surveillez les logs** régulièrement  
✅ **Activez les notifications** dans votre application  
✅ **Faites des sauvegardes** de MongoDB  

---

## 📞 Support

En cas de problème :
1. Vérifiez les logs du bot
2. Vérifiez les logs de l'application Next.js
3. Testez l'API manuellement
4. Vérifiez MongoDB

---

## 🎉 Félicitations !

Votre bot WhatsApp est maintenant opérationnel et remonte automatiquement les commandes vers votre application !

🔗 **Liens utiles:**
- Documentation API: `WHATSAPP-BOT-API.md`
- Test de l'API: `node test-final-whatsapp.js`
- Logs: `pm2 logs whatsapp-bot`

