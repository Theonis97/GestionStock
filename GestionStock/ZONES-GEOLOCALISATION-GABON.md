# 🗺️ Système de Zones et Géolocalisation - Intech Gabon

## 🎯 Vue d'ensemble

Système complet de gestion des zones géographiques de livraison avec carte interactive OpenStreetMap pour la boutique **Intech Gabon**.

---

## ✨ Fonctionnalités Principales

### 1. **Gestion des Zones** 🗺️
- Créer des zones de livraison personnalisées
- Définir le périmètre (rayon en km)
- Attribuer des couleurs pour identification visuelle
- Configurer les frais de livraison par zone
- Définir le temps de livraison estimé

### 2. **Attribution aux Livreurs** 👥
- Attribuer une ou plusieurs zones à chaque livreur
- Vue claire des zones couvertes par livreur
- Gestion flexible des territoires

### 3. **Carte Interactive** 🌍
- Visualisation sur OpenStreetMap (open source)
- Affichage des zones en cercles colorés
- Marqueurs des commandes géolocalisées
- Popups informatifs sur chaque point
- Zoom et navigation fluides

### 4. **Suivi des Commandes** 📦
- Voir toutes les commandes sur la carte
- Filtrer par zone, livreur, statut
- Icônes différentes selon le statut
- Informations détaillées au clic

---

## 🏗️ Architecture

### **Modèles de Données**

#### `DeliveryZone`
```typescript
{
  _id: ObjectId
  name: string                    // "Centre-ville Libreville"
  description?: string
  color: string                   // "#3B82F6"
  boutiqueId: ObjectId           // Lien vers la boutique
  boundaries: {
    type: 'Polygon'
    coordinates: number[][][]
  }
  center: {
    latitude: number             // -0.389
    longitude: number            // 9.454
  }
  radius?: number                // 5 (km)
  isActive: boolean
  deliveryFee?: number          // 1000 FCFA
  estimatedDeliveryTime?: number // 30 minutes
  createdAt: Date
  updatedAt: Date
}
```

#### `User` (Livreur avec zones)
```typescript
{
  ...
  deliveryZoneIds?: ObjectId[]  // Zones attribuées
  ...
}
```

#### `Order` (avec coordonnées)
```typescript
{
  ...
  latitude?: number             // Coordonnées de livraison
  longitude?: number
  ...
}
```

#### `Client` (avec adresse GPS)
```typescript
{
  ...
  latitude?: number             // Coordonnées du client
  longitude?: number
  ...
}
```

---

## 📡 APIs Disponibles

### 1. **Gestion des Zones**

#### Créer une zone
```http
POST /api/delivery-zones
Authorization: Bearer {token}
Content-Type: application/json

{
  "name": "Centre-ville Libreville",
  "description": "Zone couvrant le centre-ville",
  "color": "#3B82F6",
  "boutiqueId": "674d6e2a9f...",
  "center": {
    "latitude": -0.389,
    "longitude": 9.454
  },
  "radius": 3,
  "deliveryFee": 1000,
  "estimatedDeliveryTime": 20
}
```

#### Récupérer les zones
```http
GET /api/delivery-zones?boutiqueId={id}
Authorization: Bearer {token}
```

#### Récupérer une zone
```http
GET /api/delivery-zones/{zoneId}
Authorization: Bearer {token}
```

#### Mettre à jour une zone
```http
PUT /api/delivery-zones/{zoneId}
Authorization: Bearer {token}
Content-Type: application/json

{
  "deliveryFee": 1200,
  "estimatedDeliveryTime": 25
}
```

#### Supprimer une zone
```http
DELETE /api/delivery-zones/{zoneId}
Authorization: Bearer {token}
```

### 2. **Attribution aux Livreurs**

#### Attribuer des zones
```http
POST /api/delivery-zones/assign
Authorization: Bearer {token}
Content-Type: application/json

{
  "deliveryPersonId": "674d6e2a9f...",
  "zoneIds": ["zone1_id", "zone2_id"]
}
```

#### Récupérer les zones d'un livreur
```http
GET /api/delivery-zones/assign?deliveryPersonId={id}
Authorization: Bearer {token}
```

### 3. **Commandes Géolocalisées**

#### Récupérer les commandes pour la carte
```http
GET /api/delivery-zones/map-orders
    ?boutiqueId={id}
    &deliveryPersonId={id}
    &status=IN_TRANSIT
    &date=2024-10-30
Authorization: Bearer {token}
```

**Réponse:**
```json
{
  "orders": [
    {
      "_id": "...",
      "orderNumber": "ORD-001",
      "status": "IN_TRANSIT",
      "totalAmount": 25000,
      "deliveryAddress": "Quartier Louis, Libreville",
      "latitude": -0.395,
      "longitude": 9.458,
      "client": {
        "_id": "...",
        "firstName": "Jean",
        "lastName": "Mbadinga",
        "phone": "+24106123456"
      },
      "deliveryPerson": {
        "_id": "...",
        "firstName": "Paul",
        "lastName": "Obame"
      },
      "zone": {
        "_id": "...",
        "name": "Centre-ville",
        "color": "#3B82F6"
      },
      "createdAt": "2024-10-30T10:00:00Z"
    }
  ],
  "total": 12,
  "withCoordinates": 10,
  "withoutCoordinates": 2
}
```

---

## 🎨 Interface Utilisateur

### **Page de Gestion** (`/delivery-zones`)

#### Vue Liste 📋
- Cartes visuelles pour chaque zone
- Code couleur
- Statistiques (livreurs, frais, temps)
- Actions rapides (modifier, supprimer)

#### Vue Carte 🗺️
- Carte OpenStreetMap plein écran
- Zones affichées en cercles colorés
- Marqueurs des commandes
- Légende interactive
- Popups d'information

### **Composant de Carte** (`DeliveryMap`)

Fonctionnalités:
- ✅ Chargement dynamique de Leaflet
- ✅ Tuiles OpenStreetMap
- ✅ Marqueurs personnalisés par statut
- ✅ Popups HTML riches
- ✅ Affichage des zones en cercles
- ✅ Auto-zoom sur les marqueurs
- ✅ Légende
- ✅ Callbacks de clic

---

## 🇬🇦 Zones Suggérées pour Libreville, Gabon

### **Zone 1: Centre-ville Libreville**
- **Centre:** (-0.389, 9.454)
- **Rayon:** 3 km
- **Frais:** 1000 FCFA
- **Temps:** 20 minutes
- **Quartiers:** Batterie IV, Louis, Nombakélé

### **Zone 2: Mont-Bouët**
- **Centre:** (-0.415, 9.450)
- **Rayon:** 2 km
- **Frais:** 1500 FCFA
- **Temps:** 25 minutes
- **Quartiers:** Mont-Bouët, Lalala

### **Zone 3: Owendo**
- **Centre:** (-0.300, 9.500)
- **Rayon:** 4 km
- **Frais:** 2000 FCFA
- **Temps:** 35 minutes
- **Quartiers:** Owendo, Nzeng-Ayong

### **Zone 4: Akanda**
- **Centre:** (-0.280, 9.430)
- **Rayon:** 5 km
- **Frais:** 2500 FCFA
- **Temps:** 40 minutes
- **Quartiers:** Akanda, Ntoum

### **Zone 5: Libreville-Nord**
- **Centre:** (-0.360, 9.470)
- **Rayon:** 3 km
- **Frais:** 1200 FCFA
- **Temps:** 25 minutes
- **Quartiers:** Oloumi, Nkembo

---

## 🚀 Utilisation

### **Pour un Admin/Gestionnaire:**

#### 1. Créer les zones
```
1. Aller sur /delivery-zones
2. Cliquer "Nouvelle Zone"
3. Remplir le formulaire:
   - Nom: "Centre-ville Libreville"
   - Boutique: "Intech Gabon"
   - Coordonnées: -0.389, 9.454
   - Rayon: 3 km
   - Frais: 1000 FCFA
   - Temps: 20 min
   - Couleur: Bleu
4. Cliquer "Créer"
```

#### 2. Attribuer aux livreurs
```
1. Aller sur /users ou /delivery-persons
2. Sélectionner un livreur
3. Section "Zones de livraison"
4. Cocher les zones à attribuer
5. Sauvegarder
```

#### 3. Visualiser sur la carte
```
1. Aller sur /delivery-zones
2. Cliquer "Vue Carte"
3. Les zones apparaissent en cercles colorés
4. Les commandes apparaissent en marqueurs
5. Cliquer sur un marqueur pour voir les détails
```

### **Pour un Livreur:**

#### Voir ses zones
```
1. Se connecter
2. Dashboard affiche ses zones attribuées
3. Carte montre son territoire
4. Voir les commandes dans ses zones
```

---

## 🎨 Personnalisation des Marqueurs

### **Icônes par Statut:**

| Statut | Icône | Couleur |
|--------|-------|---------|
| En attente | 📦 | Bleu |
| En transit | 🚚 | Orange |
| Livré | ✅ | Vert |
| Annulé | ❌ | Rouge |

### **Popup d'Information:**

Contient:
- Numéro de commande
- Badge de statut
- Nom et téléphone du client
- Nom du livreur
- Adresse de livraison
- Montant de la commande
- Zone d'appartenance
- Bouton "Voir détails"

---

## 🧪 Tests

### **Script de Test** (`test-delivery-zones.js`)

Fonctionnalités testées:
1. ✅ Création de zones
2. ✅ Récupération des zones
3. ✅ Récupération d'une zone spécifique
4. ✅ Attribution à un livreur
5. ✅ Récupération des zones d'un livreur
6. ✅ Récupération des commandes géolocalisées
7. ✅ Mise à jour d'une zone
8. ✅ Suppression de zones (optionnel)

**Lancer les tests:**
```bash
# 1. Configurer le script avec votre token et IDs
# 2. Lancer
node test-delivery-zones.js
```

---

## 📊 Exemples d'Utilisation

### **Scénario 1: Configuration Initiale**

```
Admin crée 4 zones pour Libreville:
1. Centre-ville (3km, 1000 FCFA)
2. Mont-Bouët (2km, 1500 FCFA)
3. Owendo (4km, 2000 FCFA)
4. Akanda (5km, 2500 FCFA)

Attribue:
- Livreur 1: Centre-ville + Mont-Bouët
- Livreur 2: Owendo
- Livreur 3: Akanda

Résultat:
✅ Chaque livreur connaît son territoire
✅ Frais de livraison automatiques par zone
✅ Temps estimés définis
```

### **Scénario 2: Nouvelle Commande**

```
1. Commande créée avec adresse: "Batterie IV, Libreville"
2. Admin ajoute coordonnées: (-0.392, 9.456)
3. Système détecte: Zone "Centre-ville"
4. Assigne automatiquement au livreur de cette zone
5. Livreur voit la commande sur sa carte
6. Navigue vers le point exact
```

### **Scénario 3: Suivi en Temps Réel**

```
Dashboard Caissière:
1. Ouvre la carte
2. Voit toutes les zones colorées
3. Voit tous les livreurs actifs
4. Voit toutes les commandes en cours
5. Filtre par zone "Centre-ville"
6. Voit seulement les 5 commandes de cette zone
7. Clique sur une commande
8. Voit les détails complets
```

---

## 🔧 Configuration Technique

### **Leaflet (Carte)**

Version: 1.9.4 (CDN)
- CSS: `https://unpkg.com/leaflet@1.9.4/dist/leaflet.css`
- JS: `https://unpkg.com/leaflet@1.9.4/dist/leaflet.js`

### **OpenStreetMap (Tuiles)**

Provider: `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`
- Gratuit et open source
- Pas de clé API requise
- Attribution obligatoire

### **Coordonnées Gabon**

- **Libreville:** (-0.389, 9.454)
- **Port-Gentil:** (-0.719, 8.781)
- **Franceville:** (-1.633, 13.583)
- **Oyem:** (1.599, 11.579)

---

## 📱 Responsive Design

La carte s'adapte:
- 💻 **Desktop:** Plein écran, tous les contrôles
- 📱 **Tablette:** Mode adaptatif
- 📱 **Mobile:** Touch-friendly, zoom tactile

---

## 🔐 Permissions

| Rôle | Créer Zones | Modifier Zones | Supprimer Zones | Attribuer Zones | Voir Carte |
|------|-------------|----------------|-----------------|-----------------|------------|
| **ADMIN** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **GESTIONNAIRE_BOUTIQUE** | ✅ (sa boutique) | ✅ (sa boutique) | ✅ (sa boutique) | ✅ (ses livreurs) | ✅ |
| **LIVREUR** | ❌ | ❌ | ❌ | ❌ | ✅ (ses zones) |
| **CAISSIERE** | ❌ | ❌ | ❌ | ❌ | ✅ |

---

## 💡 Améliorations Futures (Optionnelles)

### Phase 2:
- 🗺️ Tracer des polygones personnalisés (pas juste des cercles)
- 📍 Géocodage automatique d'adresses
- 🚗 Calcul d'itinéraire optimal
- 📊 Heatmap des zones à forte demande
- 📱 Application mobile avec GPS temps réel
- 🔔 Notifications géolocalisées
- 📈 Analytiques par zone (ventes, délais, satisfaction)
- 🌐 Support multi-pays (Congo, Cameroun, etc.)

---

## 🎯 Avantages du Système

### **Pour la Boutique:**
- ✅ Organisation claire des territoires
- ✅ Frais de livraison justes et transparents
- ✅ Temps de livraison optimisés
- ✅ Meilleure répartition des livreurs

### **Pour les Livreurs:**
- ✅ Connaissance claire de leur zone
- ✅ Moins de déplacements inutiles
- ✅ Optimisation des tournées
- ✅ Visualisation de toutes leurs commandes

### **Pour les Clients:**
- ✅ Frais de livraison connus d'avance
- ✅ Temps de livraison réaliste
- ✅ Livraison plus rapide (livreurs spécialisés)

---

## 📚 Documentation Technique

### **Fichiers Créés:**

1. **Modèles:**
   - `lib/models.ts` - Modèle DeliveryZone + modifications User/Order/Client

2. **Base de données:**
   - `lib/mongodb.ts` - Collections deliveryZones et dailyClosures

3. **APIs:**
   - `app/api/delivery-zones/route.ts` - CRUD zones
   - `app/api/delivery-zones/[id]/route.ts` - Zone spécifique
   - `app/api/delivery-zones/assign/route.ts` - Attribution livreurs
   - `app/api/delivery-zones/map-orders/route.ts` - Commandes géolocalisées

4. **Composants:**
   - `app/components/DeliveryMap.tsx` - Carte interactive

5. **Pages:**
   - `app/delivery-zones/page.tsx` - Gestion des zones

6. **Tests:**
   - `test-delivery-zones.js` - Script de test complet

7. **Documentation:**
   - `ZONES-GEOLOCALISATION-GABON.md` - Ce fichier

---

## 🚦 Statut

✅ **SYSTÈME COMPLET ET OPÉRATIONNEL**

- ✅ Modèles de données créés
- ✅ APIs implémentées
- ✅ Carte interactive fonctionnelle
- ✅ Interface de gestion complète
- ✅ Tests disponibles
- ✅ Documentation complète

---

## 🎓 Formation Rapide

### **5 minutes pour démarrer:**

1. **Créer une zone** (2 min)
   ```
   /delivery-zones → Nouvelle Zone → Remplir → Créer
   ```

2. **Attribuer à un livreur** (1 min)
   ```
   /delivery-persons/{id} → Zones → Sélectionner → Sauvegarder
   ```

3. **Voir sur la carte** (2 min)
   ```
   /delivery-zones → Vue Carte → Explorer
   ```

---

**Version:** 1.0.0  
**Date:** 30 Octobre 2024  
**Boutique:** Intech Gabon 🇬🇦  
**Technologie:** Next.js + MongoDB + Leaflet + OpenStreetMap

