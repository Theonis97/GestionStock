/**
 * Script de test pour vérifier les problèmes du gestionnaire de boutique
 * 
 * Pour tester :
 * 1. node test-gestionnaire-boutique.js
 */

const API_BASE = 'http://localhost:3001'

// Remplacez par le token d'un gestionnaire de boutique Intech
const GESTIONNAIRE_TOKEN = 'VOTRE_TOKEN_ICI'

async function testGestionnaireBoutique() {
  console.log('🧪 Test du Gestionnaire de Boutique\n')

  const headers = {
    'Authorization': `Bearer ${GESTIONNAIRE_TOKEN}`,
    'Content-Type': 'application/json'
  }

  try {
    // 1. Vérifier les informations de l'utilisateur
    console.log('1️⃣ Vérification du profil utilisateur...')
    const userRes = await fetch(`${API_BASE}/api/auth/me`, { headers })
    if (!userRes.ok) {
      console.error('❌ Erreur lors de la récupération du profil:', userRes.status)
      return
    }
    const user = await userRes.json()
    console.log('✅ Utilisateur connecté:', user.firstName, user.lastName)
    console.log('   Rôle:', user.role)
    console.log('   Boutique ID:', user.boutiqueId || 'AUCUNE')
    
    if (!user.boutiqueId) {
      console.error('❌ PROBLÈME: Le gestionnaire n\'a pas de boutique assignée!')
      return
    }

    // 2. Vérifier les livreurs
    console.log('\n2️⃣ Récupération des livreurs...')
    const livreursRes = await fetch(`${API_BASE}/api/users?role=LIVREUR&boutiqueId=${user.boutiqueId}`, { headers })
    if (!livreursRes.ok) {
      console.error('❌ Erreur lors de la récupération des livreurs:', livreursRes.status)
      const error = await livreursRes.json()
      console.error('   Message:', error.error || error)
    } else {
      const livreurs = await livreursRes.json()
      console.log('✅ Livreurs trouvés:', livreurs.length)
      livreurs.forEach((l, i) => {
        console.log(`   ${i + 1}. ${l.firstName} ${l.lastName} - ${l.phone || 'Pas de téléphone'}`)
        console.log(`      Boutique: ${l.boutique?.name || 'PAS DE BOUTIQUE'}`)
      })
    }

    // 3. Vérifier le stock de la boutique
    console.log('\n3️⃣ Récupération du stock de la boutique...')
    const stockRes = await fetch(`${API_BASE}/api/boutiques/${user.boutiqueId}/stock`, { headers })
    if (!stockRes.ok) {
      console.error('❌ Erreur lors de la récupération du stock:', stockRes.status)
      const error = await stockRes.json()
      console.error('   Message:', error.error || error)
    } else {
      const stock = await stockRes.json()
      console.log('✅ Produits dans le stock:', stock.length)
      stock.slice(0, 5).forEach((item, i) => {
        console.log(`   ${i + 1}. ${item.warehouseProduct?.name || 'Produit inconnu'} - Qté: ${item.quantity}`)
      })
      if (stock.length > 5) {
        console.log(`   ... et ${stock.length - 5} autres produits`)
      }
    }

    // 4. Vérifier les commandes/affectations
    console.log('\n4️⃣ Récupération des commandes de la boutique...')
    const commandesRes = await fetch(`${API_BASE}/api/boutiques/${user.boutiqueId}/assignments`, { headers })
    if (!commandesRes.ok) {
      console.error('❌ Erreur lors de la récupération des commandes:', commandesRes.status)
      const error = await commandesRes.json()
      console.error('   Message:', error.error || error)
    } else {
      const commandes = await commandesRes.json()
      console.log('✅ Affectations trouvées:', commandes.length)
      commandes.slice(0, 5).forEach((cmd, i) => {
        console.log(`   ${i + 1}. ${cmd.warehouseProduct?.name || 'Produit inconnu'} - Qté: ${cmd.quantity} - Statut: ${cmd.status}`)
        console.log(`      Livreur: ${cmd.deliveryPerson?.firstName || 'Aucun'} ${cmd.deliveryPerson?.lastName || ''}`)
      })
      if (commandes.length > 5) {
        console.log(`   ... et ${commandes.length - 5} autres affectations`)
      }
    }

    // 5. Vérifier les commandes (orders)
    console.log('\n5️⃣ Récupération des commandes (orders)...')
    const ordersRes = await fetch(`${API_BASE}/api/orders`, { headers })
    if (!ordersRes.ok) {
      console.error('❌ Erreur lors de la récupération des orders:', ordersRes.status)
    } else {
      const ordersData = await ordersRes.json()
      const orders = ordersData.orders || []
      console.log('✅ Commandes trouvées:', orders.length)
      orders.slice(0, 5).forEach((order, i) => {
        console.log(`   ${i + 1}. ${order.orderNumber} - ${order.totalAmount} FCFA - Statut: ${order.status}`)
        console.log(`      Client: ${order.client?.firstName || 'Inconnu'} ${order.client?.lastName || ''}`)
        console.log(`      Boutique: ${order.boutique?.name || 'AUCUNE'}`)
      })
    }

    console.log('\n✅ Tests terminés!')

  } catch (error) {
    console.error('\n❌ Erreur générale:', error.message)
    console.error(error)
  }
}

// Fonction pour obtenir le token (à exécuter dans le navigateur)
console.log(`
📝 Pour obtenir votre token:
1. Ouvrez la console du navigateur (F12)
2. Exécutez: localStorage.getItem('auth_token')
3. Copiez le token et remplacez 'VOTRE_TOKEN_ICI' dans ce script
`)

if (GESTIONNAIRE_TOKEN === 'VOTRE_TOKEN_ICI') {
  console.error('\n❌ Veuillez d\'abord remplacer VOTRE_TOKEN_ICI par votre vrai token!')
  console.log('   Voir les instructions ci-dessus ⬆️')
} else {
  testGestionnaireBoutique()
}

