/**
 * Script pour corriger le boutiqueId du livreur Jade
 * Usage: node fix-jade-boutique.js
 */

const { MongoClient, ObjectId } = require('mongodb')

// Configuration MongoDB - MODIFIEZ SELON VOTRE CONFIGURATION
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/intech-stock'
const BOUTIQUE_ID = '6903ef549fa237ea24a6976f' // Boutique Intech

async function fixJade() {
  let client
  
  try {
    console.log('🔍 Recherche du livreur Jade...\n')
    
    // Connexion MongoDB
    client = new MongoClient(MONGODB_URI)
    await client.connect()
    console.log('✅ Connecté à MongoDB\n')
    
    const db = client.db()
    const boutiqueIdObjectId = new ObjectId(BOUTIQUE_ID)
    
    // 1. Trouver Jade (chercher par prénom ou nom)
    const jade = await db.collection('users').findOne({
      role: 'LIVREUR',
      $or: [
        { firstName: /jade/i },
        { lastName: /jade/i },
        { email: /jade/i }
      ]
    })
    
    if (!jade) {
      console.log('❌ Livreur Jade non trouvé!')
      console.log('\n📋 Liste de tous les livreurs:')
      const allDeliveryPersons = await db.collection('users').find({ role: 'LIVREUR' }).toArray()
      allDeliveryPersons.forEach(dp => {
        console.log(`   - ${dp.firstName} ${dp.lastName} (${dp.email})`)
        console.log(`     boutiqueId: ${dp.boutiqueId?.toString() || 'NULL'}`)
      })
      return
    }
    
    console.log(`✅ Jade trouvé: ${jade.firstName} ${jade.lastName}`)
    console.log(`   Email: ${jade.email}`)
    console.log(`   ID: ${jade._id}`)
    console.log(`   Ancien boutiqueId: ${jade.boutiqueId?.toString() || 'NULL'}`)
    console.log(`   Nouveau boutiqueId: ${BOUTIQUE_ID}\n`)
    
    // 2. Vérifier les commandes de Jade
    const orders = await db.collection('orders').find({
      assignedToId: jade._id
    }).toArray()
    
    console.log(`📦 ${orders.length} commande(s) trouvée(s) pour Jade`)
    
    if (orders.length > 0) {
      console.log('\n   Détails des commandes:')
      orders.slice(0, 10).forEach(order => {
        console.log(`   - ${order.orderNumber || order._id}`)
        console.log(`     createdAt: ${order.createdAt}`)
        console.log(`     deliveredAt: ${order.deliveredAt || 'NULL'}`)
        console.log(`     status: ${order.status}`)
        console.log(`     boutiqueId: ${order.boutiqueId?.toString() || 'NULL'}`)
        console.log(`     totalAmount: ${order.totalAmount || 0} FCFA`)
      })
    }
    
    // 3. Corriger le boutiqueId de Jade
    console.log('\n🔧 Correction du boutiqueId...')
    await db.collection('users').updateOne(
      { _id: jade._id },
      { 
        $set: { 
          boutiqueId: boutiqueIdObjectId,
          updatedAt: new Date()
        } 
      }
    )
    
    console.log('✅ boutiqueId corrigé!\n')
    
    // 4. Vérifier après correction
    const jadeUpdated = await db.collection('users').findOne({ _id: jade._id })
    console.log('✅ Vérification:')
    console.log(`   Nouveau boutiqueId: ${jadeUpdated.boutiqueId?.toString()}`)
    
    // 5. Vérifier les commandes de la boutique avec Jade assigné
    const ordersForBoutique = await db.collection('orders').find({
      boutiqueId: boutiqueIdObjectId,
      assignedToId: jade._id
    }).toArray()
    
    console.log(`\n📊 ${ordersForBoutique.length} commande(s) de la boutique ${BOUTIQUE_ID} assignée(s) à Jade`)
    
    console.log('\n✅ CORRECTION TERMINÉE!')
    console.log('🔄 Rafraîchissez le dashboard de la caissière maintenant.')
    
  } catch (error) {
    console.error('❌ Erreur:', error)
  } finally {
    if (client) {
      await client.close()
      console.log('\n✅ Connexion fermée')
    }
  }
}

// Exécuter
fixJade().catch(console.error)

