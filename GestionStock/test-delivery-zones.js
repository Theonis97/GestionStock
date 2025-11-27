/**
 * Script de test pour les zones de livraison et la géolocalisation
 * Usage: node test-delivery-zones.js
 */

const BASE_URL = 'http://localhost:3000'

// Configuration
const config = {
  // Token d'authentification (connectez-vous et copiez le token)
  token: 'VOTRE_TOKEN_ICI',
  
  // ID de la boutique Intech Gabon (à remplacer)
  intechGabonId: 'ID_INTECH_GABON',
  
  // ID d'un livreur (à remplacer)
  deliveryPersonId: 'ID_LIVREUR'
}

// Zones de test pour Libreville, Gabon
const testZones = [
  {
    name: 'Centre-ville Libreville',
    description: 'Zone couvrant le centre-ville de Libreville',
    color: '#3B82F6',
    center: {
      latitude: -0.389,
      longitude: 9.454
    },
    radius: 3,
    deliveryFee: 1000,
    estimatedDeliveryTime: 20
  },
  {
    name: 'Mont-Bouët',
    description: 'Quartier Mont-Bouët',
    color: '#10B981',
    center: {
      latitude: -0.415,
      longitude: 9.450
    },
    radius: 2,
    deliveryFee: 1500,
    estimatedDeliveryTime: 25
  },
  {
    name: 'Owendo',
    description: 'Zone d\'Owendo',
    color: '#F59E0B',
    center: {
      latitude: -0.300,
      longitude: 9.500
    },
    radius: 4,
    deliveryFee: 2000,
    estimatedDeliveryTime: 35
  },
  {
    name: 'Akanda',
    description: 'Zone d\'Akanda',
    color: '#8B5CF6',
    center: {
      latitude: -0.280,
      longitude: 9.430
    },
    radius: 5,
    deliveryFee: 2500,
    estimatedDeliveryTime: 40
  }
]

async function testZoneAPIs() {
  console.log('🗺️  === TEST DES APIs DE ZONES DE LIVRAISON ===\n')

  const createdZones = []

  // Test 1: Créer des zones
  console.log('📝 Test 1: Création de zones pour Intech Gabon')
  console.log('─'.repeat(50))
  
  for (const zoneData of testZones) {
    try {
      const response = await fetch(`${BASE_URL}/api/delivery-zones`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...zoneData,
          boutiqueId: config.intechGabonId
        })
      })

      if (response.ok) {
        const data = await response.json()
        createdZones.push(data.zone)
        console.log(`✅ Zone créée: ${zoneData.name}`)
        console.log(`   - ID: ${data.zone._id}`)
        console.log(`   - Couleur: ${zoneData.color}`)
        console.log(`   - Rayon: ${zoneData.radius} km`)
        console.log(`   - Frais: ${zoneData.deliveryFee} FCFA`)
      } else {
        const error = await response.json()
        console.log(`❌ Erreur: ${error.error}`)
      }
    } catch (error) {
      console.log(`❌ Erreur réseau:`, error.message)
    }
  }

  console.log('\n')

  // Test 2: Récupérer toutes les zones
  console.log('📋 Test 2: Récupération des zones')
  console.log('─'.repeat(50))
  
  try {
    const response = await fetch(
      `${BASE_URL}/api/delivery-zones?boutiqueId=${config.intechGabonId}`,
      {
        headers: {
          'Authorization': `Bearer ${config.token}`
        }
      }
    )

    if (response.ok) {
      const data = await response.json()
      console.log(`✅ ${data.zones.length} zone(s) trouvée(s)\n`)
      
      data.zones.forEach((zone, i) => {
        console.log(`${i + 1}. ${zone.name}`)
        console.log(`   - Description: ${zone.description}`)
        console.log(`   - Centre: (${zone.center.latitude}, ${zone.center.longitude})`)
        console.log(`   - Rayon: ${zone.radius} km`)
        console.log(`   - Livreurs assignés: ${zone.deliveryPersonsCount}`)
        console.log(`   - Active: ${zone.isActive ? 'Oui' : 'Non'}`)
      })
    } else {
      const error = await response.json()
      console.log(`❌ Erreur: ${error.error}`)
    }
  } catch (error) {
    console.log(`❌ Erreur réseau:`, error.message)
  }

  console.log('\n')

  // Test 3: Récupérer une zone spécifique
  if (createdZones.length > 0) {
    console.log('🔍 Test 3: Récupération d\'une zone spécifique')
    console.log('─'.repeat(50))
    
    try {
      const zoneId = createdZones[0]._id
      const response = await fetch(`${BASE_URL}/api/delivery-zones/${zoneId}`, {
        headers: {
          'Authorization': `Bearer ${config.token}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        console.log(`✅ Zone récupérée: ${data.zone.name}`)
        console.log(`   - Boutique: ${data.zone.boutique?.name}`)
        console.log(`   - Livreurs: ${data.zone.deliveryPersons.length}`)
      } else {
        const error = await response.json()
        console.log(`❌ Erreur: ${error.error}`)
      }
    } catch (error) {
      console.log(`❌ Erreur réseau:`, error.message)
    }

    console.log('\n')
  }

  // Test 4: Attribuer des zones à un livreur
  if (createdZones.length > 0 && config.deliveryPersonId !== 'ID_LIVREUR') {
    console.log('👤 Test 4: Attribution de zones à un livreur')
    console.log('─'.repeat(50))
    
    try {
      // Attribuer les 2 premières zones
      const zoneIds = createdZones.slice(0, 2).map(z => z._id)
      
      const response = await fetch(`${BASE_URL}/api/delivery-zones/assign`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          deliveryPersonId: config.deliveryPersonId,
          zoneIds
        })
      })

      if (response.ok) {
        const data = await response.json()
        console.log(`✅ Zones attribuées à ${data.deliveryPerson.firstName} ${data.deliveryPerson.lastName}`)
        data.zones.forEach((zone, i) => {
          console.log(`   ${i + 1}. ${zone.name}`)
        })
      } else {
        const error = await response.json()
        console.log(`❌ Erreur: ${error.error}`)
      }
    } catch (error) {
      console.log(`❌ Erreur réseau:`, error.message)
    }

    console.log('\n')
  }

  // Test 5: Récupérer les zones d'un livreur
  if (config.deliveryPersonId !== 'ID_LIVREUR') {
    console.log('🔍 Test 5: Récupération des zones d\'un livreur')
    console.log('─'.repeat(50))
    
    try {
      const response = await fetch(
        `${BASE_URL}/api/delivery-zones/assign?deliveryPersonId=${config.deliveryPersonId}`,
        {
          headers: {
            'Authorization': `Bearer ${config.token}`
          }
        }
      )

      if (response.ok) {
        const data = await response.json()
        console.log(`✅ Livreur: ${data.deliveryPerson.firstName} ${data.deliveryPerson.lastName}`)
        console.log(`   Zones attribuées: ${data.zones.length}\n`)
        
        data.zones.forEach((zone, i) => {
          console.log(`   ${i + 1}. ${zone.name}`)
          console.log(`      - Rayon: ${zone.radius} km`)
          console.log(`      - Frais: ${zone.deliveryFee} FCFA`)
          console.log(`      - Temps: ${zone.estimatedDeliveryTime} min`)
        })
      } else {
        const error = await response.json()
        console.log(`❌ Erreur: ${error.error}`)
      }
    } catch (error) {
      console.log(`❌ Erreur réseau:`, error.message)
    }

    console.log('\n')
  }

  // Test 6: Récupérer les commandes pour la carte
  console.log('🗺️  Test 6: Récupération des commandes pour la carte')
  console.log('─'.repeat(50))
  
  try {
    const response = await fetch(
      `${BASE_URL}/api/delivery-zones/map-orders?boutiqueId=${config.intechGabonId}`,
      {
        headers: {
          'Authorization': `Bearer ${config.token}`
        }
      }
    )

    if (response.ok) {
      const data = await response.json()
      console.log(`✅ ${data.total} commande(s) trouvée(s)`)
      console.log(`   - Avec coordonnées: ${data.withCoordinates}`)
      console.log(`   - Sans coordonnées: ${data.withoutCoordinates}\n`)
      
      if (data.orders.length > 0) {
        console.log('   Exemples:')
        data.orders.slice(0, 3).forEach((order, i) => {
          console.log(`   ${i + 1}. Commande #${order.orderNumber}`)
          console.log(`      - Client: ${order.client?.firstName} ${order.client?.lastName}`)
          console.log(`      - Position: (${order.latitude}, ${order.longitude})`)
          console.log(`      - Statut: ${order.status}`)
          console.log(`      - Zone: ${order.zone?.name || 'Non assignée'}`)
        })
      }
    } else {
      const error = await response.json()
      console.log(`❌ Erreur: ${error.error}`)
    }
  } catch (error) {
    console.log(`❌ Erreur réseau:`, error.message)
  }

  console.log('\n')

  // Test 7: Mettre à jour une zone
  if (createdZones.length > 0) {
    console.log('✏️  Test 7: Mise à jour d\'une zone')
    console.log('─'.repeat(50))
    
    try {
      const zoneId = createdZones[0]._id
      const response = await fetch(`${BASE_URL}/api/delivery-zones/${zoneId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${config.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          deliveryFee: 1200,
          estimatedDeliveryTime: 25,
          description: 'Zone mise à jour automatiquement'
        })
      })

      if (response.ok) {
        const data = await response.json()
        console.log(`✅ Zone mise à jour: ${data.zone.name}`)
        console.log(`   - Nouveaux frais: ${data.zone.deliveryFee} FCFA`)
        console.log(`   - Nouveau temps: ${data.zone.estimatedDeliveryTime} min`)
      } else {
        const error = await response.json()
        console.log(`❌ Erreur: ${error.error}`)
      }
    } catch (error) {
      console.log(`❌ Erreur réseau:`, error.message)
    }

    console.log('\n')
  }

  // Test 8: Supprimer les zones de test (optionnel)
  console.log('🗑️  Test 8: Nettoyage (suppression des zones de test)')
  console.log('─'.repeat(50))
  console.log('⚠️  DÉSACTIVÉ par défaut')
  console.log('   Pour activer, décommentez le code dans le script\n')
  
  /*
  for (const zone of createdZones) {
    try {
      const response = await fetch(`${BASE_URL}/api/delivery-zones/${zone._id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${config.token}`
        }
      })

      if (response.ok) {
        console.log(`✅ Zone supprimée: ${zone.name}`)
      } else {
        const error = await response.json()
        console.log(`❌ Erreur: ${error.error}`)
      }
    } catch (error) {
      console.log(`❌ Erreur réseau:`, error.message)
    }
  }
  */

  console.log('\n✅ === TESTS TERMINÉS ===\n')
  
  console.log('📝 Résumé:')
  console.log(`   - Zones créées: ${createdZones.length}`)
  console.log(`   - Tests réussis: Vérifiez les logs ci-dessus`)
  console.log(`\n💡 Pour utiliser la carte:`)
  console.log(`   1. Ouvrez http://localhost:3000/delivery-zones`)
  console.log(`   2. Cliquez sur "Vue Carte"`)
  console.log(`   3. Vous verrez les zones et commandes sur OpenStreetMap`)
}

// Vérifier la configuration
if (config.token === 'VOTRE_TOKEN_ICI') {
  console.log('⚠️  CONFIGURATION REQUISE')
  console.log('─'.repeat(50))
  console.log('Avant de lancer les tests:')
  console.log('\n1. Connectez-vous à l\'application')
  console.log('2. Ouvrez la console du navigateur (F12)')
  console.log('3. Tapez: localStorage.getItem(\'token\')')
  console.log('4. Copiez le token et remplacez VOTRE_TOKEN_ICI')
  console.log('\n5. Trouvez l\'ID de la boutique Intech Gabon:')
  console.log('   - Allez sur /boutiques')
  console.log('   - Cherchez "Intech Gabon"')
  console.log('   - Copiez son ID depuis l\'URL ou la console')
  console.log('\n6. (Optionnel) ID d\'un livreur pour tester l\'attribution')
  console.log('\nEnsuite, relancez: node test-delivery-zones.js')
  console.log('─'.repeat(50) + '\n')
} else {
  // Lancer les tests
  testZoneAPIs().catch(console.error)
}

