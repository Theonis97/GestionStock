# 🔍 Debug - La Carte Ne S'Affiche Pas

## 🧪 Étapes de Vérification

### **1. Ouvrir la Console (F12)**

Rechargez `/delivery-zones` et cliquez sur "Vue Carte". Dans la console, vous devriez voir:

**✅ Si tout va bien:**
```
🗺️ Chargement de Leaflet...
✅ CSS Leaflet chargé
✅ JS Leaflet chargé
✅ Boutiques chargées: X
🗺️ Initialisation de la carte...
📍 Création carte au centre: { latitude: -0.389, longitude: 9.454 }
🗺️ Ajout des tuiles OpenStreetMap...
✅ Carte créée avec succès
```

**❌ Si problème:**

**Cas 1: Leaflet ne charge pas**
```
🗺️ Chargement de Leaflet...
❌ Erreur chargement CSS Leaflet
❌ Erreur chargement JS Leaflet
```
→ **Solution:** Problème de connexion Internet ou CDN bloqué

**Cas 2: Initialisation bloquée**
```
✅ JS Leaflet chargé
⏸️ Initialisation carte en attente: { leafletLoaded: true, hasMapRef: false, hasMap: false }
```
→ **Solution:** Le conteneur de la carte n'est pas disponible

**Cas 3: window.L non disponible**
```
✅ JS Leaflet chargé
🗺️ Initialisation de la carte...
❌ window.L non disponible
```
→ **Solution:** Conflit de scripts ou chargement incomplet

---

## 🛠️ Solutions

### **Solution 1: Vérifier Internet et CDN**

Testez l'accès au CDN Leaflet:

**Dans la console du navigateur:**
```javascript
fetch('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js')
  .then(r => console.log('✅ CDN accessible:', r.status))
  .catch(e => console.error('❌ CDN inaccessible:', e))
```

**Si CDN bloqué:**
- Vérifiez votre connexion Internet
- Vérifiez si un pare-feu/proxy bloque unpkg.com
- Essayez avec un VPN si nécessaire

---

### **Solution 2: Vérifier que le Bouton Fonctionne**

**Testez dans la console:**
```javascript
// Vérifier l'état showMapView
console.log('showMapView actif?', document.querySelector('[class*="btn-primary"]')?.textContent)
```

**Devrait afficher:** `"Vue Liste"` si la carte est active, `"Vue Carte"` sinon

---

### **Solution 3: Recharger la Page Proprement**

1. **Hard Refresh:**
   - Windows/Linux: `Ctrl + Shift + R`
   - Mac: `Cmd + Shift + R`

2. **Vider le cache:**
   - F12 → Onglet Network
   - Clic droit → "Clear browser cache"
   - Recharger

---

### **Solution 4: Vérifier les Zones**

**Dans la console:**
```javascript
fetch('/api/delivery-zones')
  .then(r => r.json())
  .then(data => {
    console.log('Zones chargées:', data)
    if (data.zones && data.zones.length > 0) {
      console.log('✅ Zones disponibles:', data.zones.length)
    } else {
      console.log('ℹ️ Aucune zone créée encore')
    }
  })
```

**Si aucune zone:**
- C'est normal, la carte s'affichera quand même
- Créez une zone de test pour voir apparaître un cercle

---

## 🎨 À Quoi Doit Ressembler la Carte

### **Avec des zones:**
```
┌────────────────────────────────────────────┐
│ 🗺️ OpenStreetMap                          │
│                                            │
│     🔵 (Cercle bleu = Zone 1)             │
│                                            │
│          🟢 (Cercle vert = Zone 2)        │
│                                            │
│  📦 (Marqueur = Commande)                  │
│                                            │
│                    ┌─────────────┐         │
│                    │ Légende     │         │
│                    │ 📦 Attente  │         │
│                    │ 🚚 Transit  │         │
│                    │ ✅ Livré    │         │
│                    │ ❌ Annulé   │         │
│                    │ 0 commande  │         │
│                    └─────────────┘         │
└────────────────────────────────────────────┘
```

### **Sans zones (normal si vous venez de créer):**
```
┌────────────────────────────────────────────┐
│ 🗺️ OpenStreetMap de Libreville, Gabon    │
│                                            │
│  (Carte centrée sur -0.389, 9.454)        │
│                                            │
│                    ┌─────────────┐         │
│                    │ Légende     │         │
│                    │ 📦 Attente  │         │
│                    │ 🚚 Transit  │         │
│                    │ ✅ Livré    │         │
│                    │ ❌ Annulé   │         │
│                    │ 0 commande  │         │
│                    └─────────────┘         │
└────────────────────────────────────────────┘
```

---

## 🚨 Si Vous Voyez "Chargement de la carte..."

C'est le loader qui s'affiche pendant que Leaflet charge.

**S'il reste bloqué:**
1. Vérifiez la console pour les erreurs
2. Vérifiez votre connexion Internet
3. Essayez de recharger (Ctrl+R)

---

## ✅ Checklist

- [ ] Ouvrir `/delivery-zones`
- [ ] Cliquer sur "Vue Carte"
- [ ] Ouvrir la console (F12)
- [ ] Vérifier les logs de chargement
- [ ] Attendre 2-3 secondes max
- [ ] La carte OpenStreetMap devrait apparaître
- [ ] La légende devrait être visible en bas à droite

---

## 📸 Test Rapide

**Dans la console (une fois sur /delivery-zones en vue carte):**
```javascript
// Vérifier que Leaflet est chargé
console.log('Leaflet disponible?', typeof window.L !== 'undefined' ? '✅ Oui' : '❌ Non')

// Vérifier que la div carte existe
console.log('Div carte existe?', document.querySelector('[class*="rounded-lg"]') ? '✅ Oui' : '❌ Non')

// Forcer le rechargement si besoin
if (typeof window.L !== 'undefined') {
  console.log('✅ Leaflet OK, la carte devrait s\'afficher')
} else {
  console.log('❌ Rechargez la page (Ctrl+R)')
}
```

---

## 💡 Astuce

Si la carte ne s'affiche toujours pas après toutes ces étapes:

1. **Testez dans un autre navigateur** (Chrome, Firefox, Edge)
2. **Désactivez les extensions** (bloqueurs de pub, etc.)
3. **Mode navigation privée** pour tester sans cache

---

## 📞 Informations Utiles

**CDN Utilisé:** `https://unpkg.com/leaflet@1.9.4/`

**Coordonnées par défaut (Libreville):** 
- Latitude: `-0.389`
- Longitude: `9.454`

**Zoom par défaut:** `12`

---

**Si vous voyez les logs de chargement dans la console mais pas la carte, envoyez-moi les logs complets ! 📋**

