# Migration vers MongoDB - Guide d'installation

## Prérequis

1. **MongoDB installé et en cours d'exécution**
   - Télécharger MongoDB Community Server depuis https://www.mongodb.com/try/download/community
   - Ou utiliser MongoDB Atlas (cloud) : https://www.mongodb.com/atlas

2. **Node.js et npm installés**

## Étapes de migration

### 1. Installer MongoDB (si pas déjà fait)

**Option A: MongoDB local**
```bash
# Windows (avec Chocolatey)
choco install mongodb

# Ou télécharger depuis le site officiel et installer manuellement
```

**Option B: MongoDB Atlas (recommandé pour la production)**
- Créer un compte sur https://www.mongodb.com/atlas
- Créer un cluster gratuit
- Obtenir l'URI de connexion

### 2. Configurer l'environnement

Le fichier `.env` a été créé avec :
```
DATABASE_URL="mongodb://localhost:27017/intech-stock"
```

**Pour MongoDB Atlas, remplacer par :**
```
DATABASE_URL="mongodb+srv://username:password@cluster.mongodb.net/intech-stock"
```

### 3. Générer le client Prisma

```bash
npx prisma generate
```

### 4. Synchroniser la base de données

```bash
npx prisma db push
```

### 5. Migrer les données existantes (optionnel)

Si vous avez des données dans SQLite que vous voulez migrer :

```bash
node migrate-to-mongodb.js
```

### 6. Vérifier la migration

```bash
# Démarrer l'application
npm run dev
```

## Changements apportés

### Schéma Prisma
- ✅ Changement du provider de `sqlite` vers `mongodb`
- ✅ Conversion des IDs de `@default(uuid())` vers `@id @map("_id") @db.ObjectId`
- ✅ Ajout de `@db.ObjectId` sur toutes les clés étrangères
- ✅ Conservation de toutes les relations et contraintes

### Avantages de MongoDB
- 🚀 **Performance** : Meilleure performance pour les requêtes complexes
- 📈 **Scalabilité** : Facilement scalable horizontalement
- 🔄 **Flexibilité** : Schéma flexible pour les données JSON
- ☁️ **Cloud** : Intégration native avec MongoDB Atlas

### Notes importantes
- Les données existantes peuvent être migrées avec le script fourni
- MongoDB utilise des ObjectIds au lieu d'UUIDs
- Toutes les fonctionnalités existantes sont préservées
- Les relations Prisma fonctionnent de la même manière

## Dépannage

### Erreur de permissions Prisma
```bash
# Supprimer le cache Prisma
Remove-Item -Recurse -Force node_modules\.prisma -ErrorAction SilentlyContinue
npx prisma generate
```

### Problème de connexion MongoDB
- Vérifier que MongoDB est démarré
- Vérifier l'URL de connexion dans `.env`
- Vérifier les permissions de la base de données

### Migration des données
- Le script de migration est optionnel
- Il migre les données principales (Users, Boutiques, Produits, Commandes)
- Les données complexes peuvent nécessiter une migration manuelle
