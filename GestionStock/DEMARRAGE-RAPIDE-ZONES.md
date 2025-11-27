# 🚀 Démarrage Rapide - Zones de Livraison Intech Gabon

## ⏱️ 5 Minutes pour Commencer

### **Étape 1: Accéder à la Page de Gestion** (30 secondes)

```
1. Ouvrir votre navigateur
2. Aller sur: http://localhost:3000/delivery-zones
3. Se connecter si nécessaire
```

---

### **Étape 2: Créer Votre Première Zone** (2 minutes)

```
1. Cliquer sur le bouton "Nouvelle Zone"
   
2. Remplir le formulaire:
   ┌─────────────────────────────────────────┐
   │ Boutique: [Intech Gabon 🇬🇦]           │
   │ Nom: Centre-ville Libreville            │
   │ Description: Zone du centre-ville       │
   │ Latitude: -0.389                        │
   │ Longitude: 9.454                        │
   │ Rayon: 3 km                             │
   │ Frais: 1000 FCFA                        │
   │ Temps: 20 minutes                       │
   │ Couleur: [🔵 Bleu]                     │
   └─────────────────────────────────────────┘

3. Cliquer "Créer"

✅ Votre première zone est créée !
```

---

### **Étape 3: Voir sur la Carte** (1 minute)

```
1. Cliquer sur le bouton "Vue Carte"
2. La carte OpenStreetMap s'affiche
3. Vous voyez un cercle bleu de 3km à Libreville
4. Cliquer sur le cercle pour voir les infos

✅ Votre zone est visible !
```

---

### **Étape 4: Attribuer à un Livreur** (1 minute 30)

**Option A - Via l'API (pour développeurs):**
```javascript
fetch('/api/delivery-zones/assign', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer VOTRE_TOKEN',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    deliveryPersonId: 'ID_DU_LIVREUR',
    zoneIds: ['ID_DE_LA_ZONE']
  })
})
```

**Option B - Via l'Interface (bientôt disponible):**
```
1. Aller sur /delivery-persons
2. Sélectionner un livreur
3. Section "Zones"
4. Cocher "Centre-ville Libreville"
5. Sauvegarder

✅ Zone attribuée au livreur !
```

---

## 🗺️ Zones Recommandées pour Libreville

Copier-coller ces valeurs pour créer rapidement vos zones:

### **Zone 1: Centre-ville** 🔵
```
Nom: Centre-ville Libreville
Latitude: -0.389
Longitude: 9.454
Rayon: 3 km
Frais: 1000 FCFA
Temps: 20 min
Couleur: #3B82F6 (Bleu)
```

### **Zone 2: Mont-Bouët** 🟢
```
Nom: Mont-Bouët
Latitude: -0.415
Longitude: 9.450
Rayon: 2 km
Frais: 1500 FCFA
Temps: 25 min
Couleur: #10B981 (Vert)
```

### **Zone 3: Owendo** 🟠
```
Nom: Owendo
Latitude: -0.300
Longitude: 9.500
Rayon: 4 km
Frais: 2000 FCFA
Temps: 35 min
Couleur: #F59E0B (Orange)
```

### **Zone 4: Akanda** 🟣
```
Nom: Akanda
Latitude: -0.280
Longitude: 9.430
Rayon: 5 km
Frais: 2500 FCFA
Temps: 40 min
Couleur: #8B5CF6 (Violet)
```

---

## 🧪 Tester avec le Script

### **Préparation** (2 minutes)

```bash
# 1. Récupérer votre token
# Dans la console du navigateur (F12):
localStorage.getItem('token')
# Copier le résultat

# 2. Trouver l'ID d'Intech Gabon
# Méthode 1: Via l'API
fetch('/api/boutiques').then(r => r.json()).then(console.log)
# Chercher "Intech Gabon" et copier son _id

# Méthode 2: Via l'interface
# Aller sur /boutiques, trouver Intech Gabon, copier l'ID depuis l'URL

# 3. (Optionnel) Trouver un ID de livreur
fetch('/api/users').then(r => r.json()).then(console.log)
# Chercher un utilisateur avec role: "LIVREUR", copier son _id
```

### **Configuration** (1 minute)

```javascript
// Éditer test-delivery-zones.js

const config = {
  token: 'COLLER_VOTRE_TOKEN_ICI',
  intechGabonId: 'COLLER_ID_INTECH_GABON',
  deliveryPersonId: 'COLLER_ID_LIVREUR' // Optionnel
}
```

### **Lancer** (30 secondes)

```bash
node test-delivery-zones.js
```

**Résultat attendu:**
```
🗺️  === TEST DES APIs DE ZONES DE LIVRAISON ===

📝 Test 1: Création de zones pour Intech Gabon
──────────────────────────────────────────────────
✅ Zone créée: Centre-ville Libreville
   - ID: 674d6e2a9f...
   - Couleur: #3B82F6
   - Rayon: 3 km
   - Frais: 1000 FCFA
✅ Zone créée: Mont-Bouët
✅ Zone créée: Owendo
✅ Zone créée: Akanda

📋 Test 2: Récupération des zones
──────────────────────────────────────────────────
✅ 4 zone(s) trouvée(s)
...

✅ === TESTS TERMINÉS ===
```

---

## 🎯 Checklist de Démarrage

### **Configuration Initiale** ⚙️

- [ ] Créer 4 zones pour Libreville
- [ ] Vérifier les zones sur la carte
- [ ] Tester avec le script

### **Attribution aux Livreurs** 👥

- [ ] Lister tous les livreurs d'Intech Gabon
- [ ] Attribuer Centre-ville + Mont-Bouët au Livreur 1
- [ ] Attribuer Owendo au Livreur 2
- [ ] Attribuer Akanda au Livreur 3

### **Commandes Géolocalisées** 📍

- [ ] Ajouter coordonnées GPS à quelques clients
- [ ] Créer des commandes de test
- [ ] Vérifier qu'elles apparaissent sur la carte

### **Formation** 🎓

- [ ] Former les gestionnaires à créer des zones
- [ ] Former les livreurs à consulter la carte
- [ ] Former les caissières à suivre les commandes

---

## 📞 Aide Rapide

### **La carte ne s'affiche pas**
```
Solution:
1. Vérifier la connexion internet (Leaflet charge depuis CDN)
2. Ouvrir la console (F12) pour voir les erreurs
3. Recharger la page (Ctrl+R)
```

### **Mes zones n'apparaissent pas**
```
Solution:
1. Vérifier le filtre de boutique (sélectionner "Intech Gabon")
2. Vérifier que les zones sont bien créées (API)
3. Cliquer sur "Vue Carte" pour actualiser
```

### **Les commandes n'ont pas de marqueurs**
```
Solution:
1. Les commandes doivent avoir latitude/longitude
2. Ajouter manuellement via l'interface de commande
3. Ou via l'API lors de la création
```

### **Je ne vois pas toutes mes zones**
```
Solution:
1. Cliquer sur le "-" en haut à gauche de la carte pour dézoomer
2. Ou ajuster le zoom initial dans le code
3. Vérifier que isActive = true pour toutes les zones
```

---

## 🎨 Personnalisation Rapide

### **Changer la Couleur d'une Zone**
```
1. Liste des zones → Menu (⋮) → Modifier
2. Cliquer sur le sélecteur de couleur
3. Choisir une nouvelle couleur
4. Sauvegarder

✅ La zone change de couleur sur la carte
```

### **Ajuster le Rayon**
```
1. Modifier → Changer "Rayon"
2. Tester différentes valeurs (1-10 km)
3. Sauvegarder
4. La carte met à jour automatiquement
```

### **Changer les Frais de Livraison**
```
1. Modifier → Changer "Frais"
2. Nouvelles commandes utiliseront ce tarif
3. Anciennes commandes conservent l'ancien tarif
```

---

## 💡 Astuces

### **Trouver des Coordonnées GPS**
```
Méthode 1: Google Maps
1. Aller sur maps.google.com
2. Clic droit sur un endroit
3. Cliquer sur les coordonnées qui apparaissent
4. Copier (-0.389, 9.454)

Méthode 2: OpenStreetMap
1. Aller sur openstreetmap.org
2. Clic droit → "Afficher l'adresse"
3. Copier les coordonnées

Méthode 3: GPS du téléphone
1. Ouvrir l'app "Compass" ou "GPS"
2. Noter latitude et longitude
```

### **Optimiser les Zones**
```
- Zones urbaines denses: 2-3 km (Mont-Bouët)
- Centre-ville: 3-4 km (Centre)
- Zones périphériques: 5-8 km (Akanda)
- Zones rurales: 10+ km

Éviter les chevauchements trop importants
Préférer 4-6 zones bien définies à 10 zones confuses
```

### **Attribuer Efficacement**
```
- 1 livreur = 1-2 zones adjacentes
- Éviter de donner des zones trop éloignées
- Équilibrer la charge (nombre de commandes)
- Ajuster selon la performance
```

---

## 📚 Documentation Complète

Pour plus de détails, consulter:
- `ZONES-GEOLOCALISATION-GABON.md` - Documentation technique complète
- `IMPLEMENTATION-ZONES-COMPLETE.md` - Récapitulatif de l'implémentation
- `test-delivery-zones.js` - Script de test avec exemples

---

## ✅ Prêt à Commencer !

**Vous avez maintenant tout ce qu'il faut pour:**
- ✅ Créer des zones pour Intech Gabon
- ✅ Les visualiser sur une carte
- ✅ Les attribuer aux livreurs
- ✅ Suivre les commandes géolocalisées

**Bon démarrage ! 🚀🇬🇦**

---

**Questions? Consultez la documentation complète ou contactez le support.**

