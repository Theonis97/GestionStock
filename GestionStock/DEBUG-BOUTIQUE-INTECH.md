# 🔍 Debug - Boutique Intech

## Problème
La boutique Intech existe mais n'est pas récupérée automatiquement.

## ✅ Correction Appliquée

**Problème identifié:** L'API `/api/boutiques` retourne **directement un tableau**, pas `{ boutiques: [...] }`

**Changement:**
```typescript
// Avant (❌)
const data = await response.json()
if (data.boutiques && Array.isArray(data.boutiques)) {
  setBoutiques(data.boutiques)
  const intechGabon = data.boutiques.find(...)
}

// Après (✅)
const data = await response.json()
if (Array.isArray(data)) {
  setBoutiques(data)
  const intechGabon = data.find(...)
}
```

---

## 🧪 Comment Vérifier

### **1. Dans la Console du Navigateur (F12)**

Après avoir rechargé `/delivery-zones`, vous devriez voir:

```
✅ Boutiques chargées: X
✅ Intech Gabon trouvée: [nom de la boutique]
```

Ou si pas trouvée:
```
✅ Boutiques chargées: X
ℹ️ Intech Gabon non trouvée dans: ["Boutique 1", "Boutique 2", ...]
```

### **2. Vérifier dans MongoDB**

```bash
# Se connecter à MongoDB
mongosh "mongodb://localhost:27017/intech-stock"

# Lister toutes les boutiques
db.boutiques.find({}, { name: 1, isActive: 1 }).pretty()

# Chercher spécifiquement "Intech"
db.boutiques.find({ name: /intech/i }, { name: 1, isActive: 1 }).pretty()

# Chercher "Gabon"
db.boutiques.find({ name: /gabon/i }, { name: 1, isActive: 1 }).pretty()

# Chercher "Intech" ET "Gabon"
db.boutiques.find({ 
  name: { $regex: /intech.*gabon|gabon.*intech/i } 
}, { name: 1, isActive: 1 }).pretty()
```

### **3. Vérifier via l'API directement**

```bash
# Dans un terminal ou via Postman/curl
curl http://localhost:3000/api/boutiques \
  -H "Authorization: Bearer VOTRE_TOKEN"

# Devrait retourner un tableau JSON:
[
  {
    "_id": "...",
    "name": "Nom de la boutique",
    "email": "...",
    ...
  },
  ...
]
```

---

## 📝 Critères de Recherche

Le code cherche une boutique dont le nom contient **"intech"** ET **"gabon"** (insensible à la casse).

**Exemples qui FONCTIONNENT ✅:**
- `Intech Gabon`
- `INTECH GABON`
- `intech gabon`
- `Intech - Gabon`
- `Gabon Intech`
- `IntechGabon`

**Exemples qui NE FONCTIONNENT PAS ❌:**
- `Intech` (pas de "gabon")
- `Gabon` (pas de "intech")
- `Intech Congo` (pas "gabon")
- `Tech Gabon` (pas "intech")

---

## 🛠️ Solutions

### **Option 1: La boutique n'existe pas**

Créez-la via l'interface:
```
1. Aller sur /boutiques
2. Cliquer "Nouvelle Boutique"
3. Nom: "Intech Gabon"
4. Email: intechgabon@example.com
5. Adresse: Libreville, Gabon
6. Téléphone: +241...
7. Créer
```

### **Option 2: La boutique existe mais avec un autre nom**

Si votre boutique s'appelle différemment (ex: "Intech", "IntechGabon", "Gabon Intech Store"), deux options:

**A) Renommer la boutique:**
```
1. Aller sur /boutiques
2. Trouver votre boutique
3. Cliquer "Modifier"
4. Changer le nom pour inclure "Intech" et "Gabon"
5. Ex: "Intech Gabon"
6. Sauvegarder
```

**B) Modifier le code de recherche:**

Si vous voulez un critère différent, modifiez dans `app/delivery-zones/page.tsx`:

```typescript
// Recherche actuelle
const intechGabon = data.find((b: any) => 
  b.name && b.name.toLowerCase().includes('intech') && b.name.toLowerCase().includes('gabon')
)

// Exemples de recherches alternatives:

// Recherche juste "intech"
const intechGabon = data.find((b: any) => 
  b.name && b.name.toLowerCase().includes('intech')
)

// Recherche par ID exact
const intechGabon = data.find((b: any) => 
  b._id === 'ID_EXACT_DE_VOTRE_BOUTIQUE'
)

// Recherche par email
const intechGabon = data.find((b: any) => 
  b.email && b.email.includes('intechgabon')
)
```

### **Option 3: La boutique est inactive**

L'API ne retourne que les boutiques avec `isActive: true`.

Vérifier:
```javascript
// Dans MongoDB
db.boutiques.find({ name: /intech/i })

// Si isActive: false, réactiver:
db.boutiques.updateOne(
  { name: /intech.*gabon/i },
  { $set: { isActive: true } }
)
```

---

## 📊 Logs de Debug

Avec les nouveaux logs, vous verrez dans la console:

```javascript
// Si tout va bien
✅ Boutiques chargées: 3
✅ Intech Gabon trouvée: Intech Gabon

// Si Intech Gabon n'est pas trouvée
✅ Boutiques chargées: 3
ℹ️ Intech Gabon non trouvée dans: [
  "Boutique Centrale",
  "Boutique Akwa",
  "Intech Congo"
]
// ↑ Cela vous montre exactement quelles boutiques existent

// Si aucune boutique
✅ Boutiques chargées: 0
ℹ️ Intech Gabon non trouvée dans: []

// Si erreur API
❌ Erreur API boutiques: 401
// ou
❌ Erreur lors du chargement des boutiques: [détails]
```

---

## ✅ Vérification Finale

Après la correction, sur `/delivery-zones`:

1. **Ouvrir la console (F12)**
2. **Recharger la page**
3. **Chercher les logs:**
   - `✅ Boutiques chargées: X` (X doit être > 0)
   - `✅ Intech Gabon trouvée: ...` (si trouvée)
   - ou `ℹ️ Intech Gabon non trouvée dans: [...]` (liste les boutiques existantes)

4. **Vérifier le sélecteur de boutique:**
   - Doit afficher toutes les boutiques
   - "Intech Gabon 🇬🇦" doit être auto-sélectionnée si elle existe

---

## 💡 Astuce

Si vous voulez toujours voir le nom exact de vos boutiques:

```javascript
// Ajouter dans la console du navigateur sur /delivery-zones
fetch('/api/boutiques')
  .then(r => r.json())
  .then(boutiques => {
    console.table(boutiques.map(b => ({ 
      ID: b._id, 
      Nom: b.name,
      Email: b.email,
      Active: b.isActive 
    })))
  })
```

Cela affichera un tableau formaté de toutes vos boutiques.

---

**La page devrait maintenant récupérer correctement Intech Gabon ! 🇬🇦✅**

