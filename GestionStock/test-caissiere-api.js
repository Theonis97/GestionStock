/**
 * Script de test pour les APIs Caissière
 * Usage: node test-caissiere-api.js
 */

const BASE_URL = 'http://localhost:3000'

// Configuration: Remplacer avec vos vraies données
const config = {
  // Token d'authentification (connectez-vous d'abord et copiez le token)
  token: 'VOTRE_TOKEN_ICI',
  
  // ID d'un livreur (remplacer par un vrai ID)
  deliveryPersonId: '674d6e2a9f...',
  
  // Date de test
  date: new Date().toISOString().split('T')[0]
}

async function testAPI() {
  console.log('🧪 === TEST DES APIs CAISSIÈRE ===\n')

  // Test 1: Récupérer les statistiques des livreurs
  console.log('📊 Test 1: Statistiques des livreurs')
  console.log('─────────────────────────────────────')
  try {
    const response = await fetch(
      `${BASE_URL}/api/caissiere/delivery-persons/stats?date=${config.date}`,
      {
        headers: {
          'Authorization': `Bearer ${config.token}`
        }
      }
    )
    
    if (response.ok) {
      const data = await response.json()
      console.log('✅ Succès!')
      console.log(`   - Date: ${data.date}`)
      console.log(`   - Livreurs actifs: ${data.globalStats.totalDeliveryPersons}`)
      console.log(`   - Commandes totales: ${data.globalStats.totalOrders}`)
      console.log(`   - Ventes totales: ${data.globalStats.totalAmount.toLocaleString()} FCFA`)
      console.log(`   - Encaissé: ${data.globalStats.paidAmount.toLocaleString()} FCFA`)
      console.log(`   - Impayé: ${data.globalStats.unpaidAmount.toLocaleString()} FCFA\n`)
      
      if (data.deliveryPersonsStats.length > 0) {
        console.log('   Détail par livreur:')
        data.deliveryPersonsStats.forEach((dp, i) => {
          console.log(`   ${i + 1}. ${dp.deliveryPerson.firstName} ${dp.deliveryPerson.lastName}`)
          console.log(`      - Commandes: ${dp.totalOrders} (${dp.completedOrders} livrées)`)
          console.log(`      - Ventes: ${dp.totalAmount.toLocaleString()} FCFA`)
          console.log(`      - Encaissé: ${dp.paidAmount.toLocaleString()} FCFA`)
        })
      }
    } else {
      const error = await response.json()
      console.log(`❌ Erreur ${response.status}:`, error.error)
    }
  } catch (error) {
    console.log('❌ Erreur:', error.message)
  }
  
  console.log('\n')

  // Test 2: Voir les caisses des boutiques
  console.log('🏪 Test 2: Caisses des boutiques')
  console.log('─────────────────────────────────────')
  try {
    const response = await fetch(
      `${BASE_URL}/api/caissiere/boutiques/cash?date=${config.date}`,
      {
        headers: {
          'Authorization': `Bearer ${config.token}`
        }
      }
    )
    
    if (response.ok) {
      const data = await response.json()
      console.log('✅ Succès!')
      console.log(`   - Date: ${data.date}`)
      console.log(`   - Boutiques: ${data.globalTotals.totalBoutiques}`)
      console.log(`   - Livreurs: ${data.globalTotals.totalDeliveryPersons}`)
      console.log(`   - Livreurs clôturés: ${data.globalTotals.closedDeliveryPersons}`)
      console.log(`   - Ventes totales: ${data.globalTotals.totalAmount.toLocaleString()} FCFA`)
      console.log(`   - Cash collecté: ${data.globalTotals.totalCashCollected.toLocaleString()} FCFA\n`)
      
      if (data.boutiques.length > 0) {
        console.log('   Détail par boutique:')
        data.boutiques.forEach((b, i) => {
          console.log(`   ${i + 1}. ${b.boutique.name}`)
          console.log(`      - Commandes: ${b.totalOrders}`)
          console.log(`      - Ventes: ${b.totalAmount.toLocaleString()} FCFA`)
          console.log(`      - Cash collecté: ${b.totalCashCollected.toLocaleString()} FCFA`)
          console.log(`      - Différence: ${b.difference.toLocaleString()} FCFA ${b.difference >= 0 ? '✅' : '⚠️'}`)
          console.log(`      - Livreurs clôturés: ${b.closedDeliveryPersons}/${b.totalDeliveryPersons}`)
        })
      }
    } else {
      const error = await response.json()
      console.log(`❌ Erreur ${response.status}:`, error.error)
    }
  } catch (error) {
    console.log('❌ Erreur:', error.message)
  }
  
  console.log('\n')

  // Test 3: Récupérer les commandes d'un livreur
  console.log('📦 Test 3: Commandes d\'un livreur')
  console.log('─────────────────────────────────────')
  try {
    const response = await fetch(
      `${BASE_URL}/api/caissiere/delivery-persons/orders?deliveryPersonId=${config.deliveryPersonId}&date=${config.date}`,
      {
        headers: {
          'Authorization': `Bearer ${config.token}`
        }
      }
    )
    
    if (response.ok) {
      const data = await response.json()
      console.log('✅ Succès!')
      console.log(`   - Commandes trouvées: ${data.orders.length}\n`)
      
      if (data.orders.length > 0) {
        data.orders.slice(0, 5).forEach((order, i) => {
          console.log(`   ${i + 1}. Commande #${order.orderNumber}`)
          console.log(`      - Client: ${order.client?.firstName} ${order.client?.lastName}`)
          console.log(`      - Montant: ${order.totalAmount.toLocaleString()} FCFA`)
          console.log(`      - Statut: ${order.status}`)
          console.log(`      - Payé: ${order.paidAt ? '✅ Oui' : '❌ Non'}`)
        })
        
        if (data.orders.length > 5) {
          console.log(`   ... et ${data.orders.length - 5} autres commandes`)
        }
      }
    } else {
      const error = await response.json()
      console.log(`❌ Erreur ${response.status}:`, error.error)
    }
  } catch (error) {
    console.log('❌ Erreur:', error.message)
  }
  
  console.log('\n')

  // Test 4: Clôturer une journée (ATTENTION: ceci va réellement clôturer!)
  console.log('🔒 Test 4: Clôture d\'une journée')
  console.log('─────────────────────────────────────')
  console.log('⚠️  TEST DÉSACTIVÉ PAR DÉFAUT')
  console.log('   Pour activer ce test, décommentez le code ci-dessous')
  console.log('   et assurez-vous d\'avoir un vrai deliveryPersonId\n')
  
  /*
  try {
    const response = await fetch(
      `${BASE_URL}/api/caissiere/delivery-persons/close-day`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          deliveryPersonId: config.deliveryPersonId,
          date: config.date,
          cashCollected: 45000,
          notes: 'Test de clôture via script'
        })
      }
    )
    
    if (response.ok) {
      const data = await response.json()
      console.log('✅ Succès!', data.message)
      console.log(`   - Commandes: ${data.closure.totalOrders}`)
      console.log(`   - Ventes: ${data.closure.totalAmount.toLocaleString()} FCFA`)
      console.log(`   - Cash collecté: ${data.closure.cashCollected.toLocaleString()} FCFA`)
      console.log(`   - Différence: ${data.closure.difference.toLocaleString()} FCFA`)
    } else {
      const error = await response.json()
      console.log(`❌ Erreur ${response.status}:`, error.error)
    }
  } catch (error) {
    console.log('❌ Erreur:', error.message)
  }
  */
  
  console.log('\n')

  // Test 5: Récupérer les clôtures
  console.log('📋 Test 5: Récupérer les clôtures')
  console.log('─────────────────────────────────────')
  try {
    const response = await fetch(
      `${BASE_URL}/api/caissiere/delivery-persons/close-day?date=${config.date}`,
      {
        headers: {
          'Authorization': `Bearer ${config.token}`
        }
      }
    )
    
    if (response.ok) {
      const data = await response.json()
      console.log('✅ Succès!')
      console.log(`   - Clôtures trouvées: ${data.closures.length}\n`)
      
      if (data.closures.length > 0) {
        data.closures.forEach((closure, i) => {
          console.log(`   ${i + 1}. ${closure.deliveryPerson?.firstName} ${closure.deliveryPerson?.lastName}`)
          console.log(`      - Date: ${new Date(closure.date).toLocaleDateString('fr-FR')}`)
          console.log(`      - Commandes: ${closure.totalOrders}`)
          console.log(`      - Cash collecté: ${closure.cashCollected.toLocaleString()} FCFA`)
          console.log(`      - Différence: ${closure.difference.toLocaleString()} FCFA`)
          console.log(`      - Clôturé par: ${closure.closedBy?.firstName} ${closure.closedBy?.lastName}`)
          console.log(`      - Le: ${new Date(closure.closedAt).toLocaleString('fr-FR')}`)
        })
      } else {
        console.log('   Aucune clôture trouvée pour cette date')
      }
    } else {
      const error = await response.json()
      console.log(`❌ Erreur ${response.status}:`, error.error)
    }
  } catch (error) {
    console.log('❌ Erreur:', error.message)
  }
  
  console.log('\n')
  console.log('✅ === TESTS TERMINÉS ===')
  console.log('\n📝 Notes:')
  console.log('   - Assurez-vous d\'être authentifié (token valide)')
  console.log('   - Remplacez deliveryPersonId par un vrai ID')
  console.log('   - Le test de clôture est désactivé par défaut')
  console.log('   - Tous les tests en lecture sont sûrs')
}

// Vérifier la configuration
if (config.token === 'VOTRE_TOKEN_ICI') {
  console.log('⚠️  CONFIGURATION REQUISE')
  console.log('─────────────────────────────────────')
  console.log('Avant de lancer les tests:')
  console.log('1. Connectez-vous à l\'application')
  console.log('2. Ouvrez la console du navigateur (F12)')
  console.log('3. Tapez: localStorage.getItem(\'token\')')
  console.log('4. Copiez le token et remplacez VOTRE_TOKEN_ICI')
  console.log('5. Trouvez un ID de livreur et remplacez deliveryPersonId')
  console.log('')
  console.log('Ensuite, relancez: node test-caissiere-api.js')
  console.log('─────────────────────────────────────\n')
} else {
  // Lancer les tests
  testAPI().catch(console.error)
}

