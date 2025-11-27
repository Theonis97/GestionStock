/**
 * DIAGNOSTIC COMPLET - Pourquoi la caissière ne voit rien
 * 
 * Ce script vérifie TOUT : livreurs, commandes, filtres, etc.
 * 
 * Usage: node diagnostic-complet-caissiere.js
 */

const { MongoClient, ObjectId } = require('mongodb')

// Configuration MongoDB
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/intech-stock'
const BOUTIQUE_ID = '6903ef549fa237ea24a6976f'
const DATE_TEST = '2025-11-06' // Date du dashboard

async function diagnosticComplet() {
  let client
  
  try {
    console.log('🔍 DIAGNOSTIC COMPLET - Caissière\n')
    console.log('='.repeat(60))
    
    client = new MongoClient(MONGODB_URI)
    await client.connect()
    console.log('✅ Connecté à MongoDB\n')
    
    const db = client.db()
    const boutiqueIdObjectId = new ObjectId(BOUTIQUE_ID)
    
    // ============================================
    // ÉTAPE 1 : Vérifier la boutique
    // ============================================
    console.log('📋 ÉTAPE 1: Vérification de la boutique')
    const boutique = await db.collection('boutiques').findOne({ _id: boutiqueIdObjectId })
    if (!boutique) {
      console.log(`❌ Boutique ${BOUTIQUE_ID} NON TROUVÉE!\n`)
      return
    }
    console.log(`✅ Boutique trouvée: ${boutique.name}\n`)
    
    // ============================================
    // ÉTAPE 2 : Trouver TOUS les livreurs
    // ============================================
    console.log('📋 ÉTAPE 2: Liste de TOUS les livreurs')
    const tousLivreurs = await db.collection('users').find({ role: 'LIVREUR' }).toArray()
    console.log(`📊 ${tousLivreurs.length} livreur(s) dans le système:\n`)
    
    tousLivreurs.forEach(dp => {
      const boutiqueIdStr = dp.boutiqueId?.toString() || 'NULL'
      const isCorrect = boutiqueIdStr === BOUTIQUE_ID
      const status = isCorrect ? '✅' : '❌'
      console.log(`${status} ${dp.firstName} ${dp.lastName}`)
      console.log(`   ID: ${dp._id}`)
      console.log(`   Email: ${dp.email || 'N/A'}`)
      console.log(`   boutiqueId: ${boutiqueIdStr}`)
      console.log(`   isActive: ${dp.isActive !== false}`)
      console.log('')
    })
    
    // ============================================
    // ÉTAPE 3 : Livreurs de la boutique
    // ============================================
    console.log('📋 ÉTAPE 3: Livreurs avec le bon boutiqueId')
    const livreursBoutique = await db.collection('users').find({
      role: 'LIVREUR',
      boutiqueId: boutiqueIdObjectId
    }).toArray()
    
    console.log(`📊 ${livreursBoutique.length} livreur(s) avec boutiqueId = ${BOUTIQUE_ID}:\n`)
    livreursBoutique.forEach(dp => {
      console.log(`✅ ${dp.firstName} ${dp.lastName} (${dp._id})`)
    })
    console.log('')
    
    // ============================================
    // ÉTAPE 4 : Commandes de la boutique
    // ============================================
    console.log('📋 ÉTAPE 4: Commandes de la boutique')
    const startDate = new Date(DATE_TEST)
    startDate.setHours(0, 0, 0, 0)
    const endDate = new Date(DATE_TEST)
    endDate.setHours(23, 59, 59, 999)
    
    // Commandes créées ce jour
    const ordersCreated = await db.collection('orders').find({
      boutiqueId: boutiqueIdObjectId,
      createdAt: { $gte: startDate, $lte: endDate }
    }).toArray()
    
    console.log(`📊 ${ordersCreated.length} commande(s) CRÉÉES le ${DATE_TEST} pour cette boutique\n`)
    
    // Commandes livrées/payées ce jour (même si créées avant)
    const ordersDelivered = await db.collection('orders').find({
      boutiqueId: boutiqueIdObjectId,
      $or: [
        { deliveredAt: { $gte: startDate, $lte: endDate } },
        { paidAt: { $gte: startDate, $lte: endDate } }
      ]
    }).toArray()
    
    console.log(`📊 ${ordersDelivered.length} commande(s) LIVRÉES/PAYÉES le ${DATE_TEST} pour cette boutique\n`)
    
    // ============================================
    // ÉTAPE 5 : Commandes avec livreurs assignés
    // ============================================
    console.log('📋 ÉTAPE 5: Commandes avec livreurs assignés')
    const ordersWithDeliveryPersons = await db.collection('orders').find({
      boutiqueId: boutiqueIdObjectId,
      assignedToId: { $ne: null },
      $or: [
        { createdAt: { $gte: startDate, $lte: endDate } },
        { deliveredAt: { $gte: startDate, $lte: endDate } },
        { paidAt: { $gte: startDate, $lte: endDate } }
      ]
    }).toArray()
    
    console.log(`📊 ${ordersWithDeliveryPersons.length} commande(s) avec livreurs assignés\n`)
    
    if (ordersWithDeliveryPersons.length > 0) {
      console.log('   Détails des commandes:')
      ordersWithDeliveryPersons.forEach(order => {
        console.log(`   - ${order.orderNumber || order._id}`)
        console.log(`     assignedToId: ${order.assignedToId?.toString()}`)
        console.log(`     status: ${order.status}`)
        console.log(`     createdAt: ${order.createdAt}`)
        console.log(`     deliveredAt: ${order.deliveredAt || 'NULL'}`)
        console.log(`     totalAmount: ${order.totalAmount || 0} FCFA`)
        console.log('')
      })
      
      // Récupérer les IDs des livreurs assignés
      const assignedIds = [...new Set(ordersWithDeliveryPersons.map(o => o.assignedToId?.toString()).filter(Boolean))]
      console.log(`📊 ${assignedIds.length} livreur(s) unique(s) assigné(s) aux commandes:`)
      assignedIds.forEach(id => {
        console.log(`   - ${id}`)
      })
      console.log('')
      
      // Vérifier ces livreurs
      const assignedPersons = await db.collection('users').find({
        _id: { $in: assignedIds.map(id => new ObjectId(id)) },
        role: 'LIVREUR'
      }).toArray()
      
      console.log('   Détails de ces livreurs:')
      assignedPersons.forEach(dp => {
        const boutiqueIdStr = dp.boutiqueId?.toString() || 'NULL'
        const isCorrect = boutiqueIdStr === BOUTIQUE_ID
        const status = isCorrect ? '✅' : '❌ INCORRECT'
        console.log(`   ${status} ${dp.firstName} ${dp.lastName}`)
        console.log(`     boutiqueId: ${boutiqueIdStr}`)
        console.log(`     Attendu: ${BOUTIQUE_ID}`)
        if (!isCorrect) {
          console.log(`     ⚠️  PROBLÈME: Ce livreur doit avoir boutiqueId = ${BOUTIQUE_ID}`)
        }
        console.log('')
      })
    }
    
    // ============================================
    // ÉTAPE 6 : Chercher Jade spécifiquement
    // ============================================
    console.log('📋 ÉTAPE 6: Recherche spécifique de Jade')
    const jade = await db.collection('users').findOne({
      role: 'LIVREUR',
      $or: [
        { firstName: /jade/i },
        { lastName: /jade/i },
        { email: /jade/i }
      ]
    })
    
    if (jade) {
      console.log(`✅ Jade trouvé: ${jade.firstName} ${jade.lastName}`)
      console.log(`   ID: ${jade._id}`)
      console.log(`   boutiqueId: ${jade.boutiqueId?.toString() || 'NULL'}`)
      console.log(`   Attendu: ${BOUTIQUE_ID}`)
      
      const jadeBoutiqueId = jade.boutiqueId?.toString()
      if (jadeBoutiqueId !== BOUTIQUE_ID) {
        console.log(`\n❌ PROBLÈME: Jade a le mauvais boutiqueId!`)
        console.log(`   Actuel: ${jadeBoutiqueId || 'NULL'}`)
        console.log(`   Attendu: ${BOUTIQUE_ID}`)
      } else {
        console.log(`\n✅ Jade a le bon boutiqueId`)
      }
      
      // Commandes de Jade
      const jadeOrders = await db.collection('orders').find({
        assignedToId: jade._id,
        $or: [
          { createdAt: { $gte: startDate, $lte: endDate } },
          { deliveredAt: { $gte: startDate, $lte: endDate } },
          { paidAt: { $gte: startDate, $lte: endDate } }
        ]
      }).toArray()
      
      console.log(`\n📦 ${jadeOrders.length} commande(s) de Jade pour le ${DATE_TEST}`)
      
      if (jadeOrders.length > 0) {
        console.log('\n   Détails:')
        jadeOrders.forEach(order => {
          console.log(`   - ${order.orderNumber || order._id}`)
          console.log(`     boutiqueId: ${order.boutiqueId?.toString() || 'NULL'}`)
          console.log(`     status: ${order.status}`)
          console.log(`     totalAmount: ${order.totalAmount || 0} FCFA`)
          
          const orderBoutiqueId = order.boutiqueId?.toString()
          if (orderBoutiqueId !== BOUTIQUE_ID) {
            console.log(`     ⚠️  PROBLÈME: La commande a un autre boutiqueId!`)
          }
        })
      }
    } else {
      console.log('❌ Jade non trouvé dans les livreurs')
    }
    console.log('')
    
    // ============================================
    // ÉTAPE 7 : Simulation du filtre API
    // ============================================
    console.log('📋 ÉTAPE 7: Simulation du filtre utilisé par l\'API')
    
    if (livreursBoutique.length > 0) {
      const deliveryPersonIds = livreursBoutique.map(dp => dp._id)
      
      const ordersWithFilter = await db.collection('orders').find({
        boutiqueId: boutiqueIdObjectId,
        assignedToId: { $in: deliveryPersonIds },
        $or: [
          { createdAt: { $gte: startDate, $lte: endDate } },
          { deliveredAt: { $gte: startDate, $lte: endDate } },
          { paidAt: { $gte: startDate, $lte: endDate } }
        ]
      }).toArray()
      
      console.log(`📊 ${ordersWithFilter.length} commande(s) trouvée(s) avec le filtre API\n`)
      
      if (ordersWithFilter.length === 0 && ordersWithDeliveryPersons.length > 0) {
        console.log('❌ PROBLÈME IDENTIFIÉ!')
        console.log('   Des commandes existent mais ne passent pas le filtre API.')
        console.log('   Raison: Les livreurs assignés n\'ont pas le bon boutiqueId.\n')
      }
    } else {
      console.log('❌ Aucun livreur avec le bon boutiqueId')
      console.log('   C\'est pour ça que la caissière ne voit rien!\n')
    }
    
    // ============================================
    // RÉSUMÉ ET RECOMMANDATIONS
    // ============================================
    console.log('='.repeat(60))
    console.log('📋 RÉSUMÉ ET RECOMMANDATIONS')
    console.log('='.repeat(60))
    console.log('')
    
    const livreursAvecBonBoutiqueId = livreursBoutique.length
    const livreursAvecCommandesMaisMauvaisBoutiqueId = assignedPersons?.filter(dp => {
      const boutiqueIdStr = dp.boutiqueId?.toString() || 'NULL'
      return boutiqueIdStr !== BOUTIQUE_ID
    }).length || 0
    
    if (livreursAvecBonBoutiqueId === 0) {
      console.log('❌ PROBLÈME CRITIQUE: Aucun livreur avec le bon boutiqueId!')
      console.log('   SOLUTION: Corrigez les boutiqueId de tous les livreurs qui ont des commandes.')
    } else if (livreursAvecCommandesMaisMauvaisBoutiqueId > 0) {
      console.log(`⚠️  PROBLÈME: ${livreursAvecCommandesMaisMauvaisBoutiqueId} livreur(s) avec des commandes mais mauvais boutiqueId`)
      console.log('   SOLUTION: Utilisez le script de correction automatique.')
    } else {
      console.log('✅ Tout semble correct au niveau des données.')
      console.log('   Si le problème persiste, vérifiez que le serveur a été redémarré.')
    }
    
    console.log('')
    console.log('🔧 COMMANDES DE CORRECTION:')
    console.log('   1. node fix-jade-boutique.js (pour Jade spécifiquement)')
    console.log('   2. Utilisez l\'endpoint /api/admin/fix-delivery-persons-boutique')
    console.log('   3. Redémarrez le serveur: npm run dev')
    console.log('')
    
  } catch (error) {
    console.error('❌ Erreur:', error)
  } finally {
    if (client) {
      await client.close()
      console.log('✅ Connexion fermée')
    }
  }
}

// Exécuter
diagnosticComplet().catch(console.error)

