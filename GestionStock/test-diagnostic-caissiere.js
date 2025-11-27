/**
 * Script de diagnostic pour vérifier pourquoi les transactions ne s'affichent pas
 * 
 * Usage: node test-diagnostic-caissiere.js
 */

const { MongoClient, ObjectId } = require('mongodb')

// Configuration MongoDB - MODIFIEZ SELON VOTRE CONFIGURATION
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/intech-stock'
const BOUTIQUE_ID = '6903ef549fa237ea24a6976f' // ID de la boutique Intech

async function diagnostic() {
  let client
  
  try {
    console.log('🔍 Démarrage du diagnostic...\n')
    
    // Connexion MongoDB
    client = new MongoClient(MONGODB_URI)
    await client.connect()
    console.log('✅ Connecté à MongoDB\n')
    
    const db = client.db()
    const boutiqueIdObjectId = new ObjectId(BOUTIQUE_ID)
    
    // 1. Vérifier la boutique
    console.log('📋 ÉTAPE 1: Vérification de la boutique')
    const boutique = await db.collection('boutiques').findOne({ _id: boutiqueIdObjectId })
    if (!boutique) {
      console.log(`❌ Boutique ${BOUTIQUE_ID} non trouvée!\n`)
      return
    }
    console.log(`✅ Boutique trouvée: ${boutique.name}\n`)
    
    // 2. Vérifier les livreurs de cette boutique
    console.log('📋 ÉTAPE 2: Vérification des livreurs')
    const deliveryPersons = await db.collection('users').find({
      role: 'LIVREUR',
      boutiqueId: boutiqueIdObjectId
    }).toArray()
    
    console.log(`📊 ${deliveryPersons.length} livreur(s) trouvé(s) pour cette boutique:`)
    deliveryPersons.forEach(dp => {
      console.log(`   - ${dp.firstName} ${dp.lastName} (${dp._id})`)
      console.log(`     boutiqueId: ${dp.boutiqueId?.toString() || 'NULL'}`)
      console.log(`     isActive: ${dp.isActive !== false}`)
    })
    console.log('')
    
    if (deliveryPersons.length === 0) {
      console.log('⚠️  Aucun livreur trouvé pour cette boutique!\n')
    }
    
    // 3. Vérifier les commandes de cette boutique
    console.log('📋 ÉTAPE 3: Vérification des commandes')
    
    // Commandes créées aujourd'hui
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const endOfToday = new Date()
    endOfToday.setHours(23, 59, 59, 999)
    
    const ordersToday = await db.collection('orders').find({
      boutiqueId: boutiqueIdObjectId,
      createdAt: { $gte: today, $lte: endOfToday }
    }).toArray()
    
    console.log(`📊 ${ordersToday.length} commande(s) créée(s) aujourd'hui pour cette boutique`)
    
    if (ordersToday.length > 0) {
      console.log('\n   Détails des commandes:')
      ordersToday.forEach(order => {
        console.log(`   - ${order.orderNumber || order._id}`)
        console.log(`     createdAt: ${order.createdAt}`)
        console.log(`     assignedToId: ${order.assignedToId?.toString() || 'NULL'}`)
        console.log(`     status: ${order.status}`)
        console.log(`     totalAmount: ${order.totalAmount || 0} FCFA`)
      })
    }
    console.log('')
    
    // 4. Vérifier les correspondances livreur-commandes
    console.log('📋 ÉTAPE 4: Vérification des correspondances')
    
    if (deliveryPersons.length > 0 && ordersToday.length > 0) {
      const deliveryPersonIds = deliveryPersons.map(dp => dp._id)
      
      const ordersWithDeliveryPersons = ordersToday.filter(o => {
        if (!o.assignedToId) return false
        const assignedId = o.assignedToId.toString()
        return deliveryPersonIds.some(dpId => dpId.toString() === assignedId)
      })
      
      console.log(`📊 ${ordersWithDeliveryPersons.length} commande(s) assignée(s) aux livreurs de cette boutique`)
      
      if (ordersWithDeliveryPersons.length === 0 && ordersToday.length > 0) {
        console.log('\n⚠️  PROBLÈME DÉTECTÉ:')
        console.log('   Des commandes existent mais ne sont pas assignées aux livreurs de cette boutique!')
        console.log('\n   IDs des livreurs assignés aux commandes:')
        const assignedIds = [...new Set(ordersToday.map(o => o.assignedToId?.toString()).filter(Boolean))]
        assignedIds.forEach(id => {
          console.log(`   - ${id}`)
        })
        
        // Vérifier ces livreurs
        if (assignedIds.length > 0) {
          const assignedPersons = await db.collection('users').find({
            _id: { $in: assignedIds.map(id => new ObjectId(id)) },
            role: 'LIVREUR'
          }).toArray()
          
          console.log('\n   Détails de ces livreurs:')
          assignedPersons.forEach(dp => {
            console.log(`   - ${dp.firstName} ${dp.lastName}`)
            console.log(`     boutiqueId: ${dp.boutiqueId?.toString() || 'NULL'}`)
            console.log(`     ⚠️  Ce livreur devrait avoir boutiqueId = ${BOUTIQUE_ID}`)
          })
        }
      }
    }
    console.log('')
    
    // 5. Vérifier les commandes livrées/payées
    console.log('📋 ÉTAPE 5: Vérification des commandes livrées/payées')
    
    const deliveredOrders = ordersToday.filter(o => 
      o.status === 'DELIVERED' || o.status === 'PAID' || o.status === 'CLOSED'
    )
    
    console.log(`📊 ${deliveredOrders.length} commande(s) livrée(s)/payée(s) aujourd'hui`)
    console.log('')
    
    // 6. Résumé et recommandations
    console.log('📋 RÉSUMÉ ET RECOMMANDATIONS')
    console.log('='.repeat(50))
    
    if (deliveryPersons.length === 0) {
      console.log('\n❌ PROBLÈME: Aucun livreur trouvé pour cette boutique')
      console.log('   SOLUTION: Vérifiez que les livreurs ont bien un boutiqueId =', BOUTIQUE_ID)
    } else if (ordersToday.length === 0) {
      console.log('\n⚠️  Aucune commande créée aujourd\'hui pour cette boutique')
      console.log('   C\'est normal si aucune commande n\'a été créée aujourd\'hui')
    } else {
      const deliveryPersonIds = deliveryPersons.map(dp => dp._id)
      const ordersWithDeliveryPersons = ordersToday.filter(o => {
        if (!o.assignedToId) return false
        return deliveryPersonIds.some(dpId => dpId.toString() === o.assignedToId.toString())
      })
      
      if (ordersWithDeliveryPersons.length === 0) {
        console.log('\n❌ PROBLÈME: Les commandes ne sont pas assignées aux livreurs de cette boutique')
        console.log('   SOLUTION: Utilisez l\'endpoint /api/admin/fix-delivery-persons-boutique')
        console.log('   ou corrigez manuellement les boutiqueId des livreurs dans MongoDB')
      } else {
        console.log('\n✅ Tout semble correct!')
        console.log(`   ${ordersWithDeliveryPersons.length} commande(s) trouvée(s) pour les livreurs de cette boutique`)
      }
    }
    
  } catch (error) {
    console.error('❌ Erreur:', error)
  } finally {
    if (client) {
      await client.close()
      console.log('\n✅ Connexion fermée')
    }
  }
}

// Exécuter le diagnostic
diagnostic().catch(console.error)

