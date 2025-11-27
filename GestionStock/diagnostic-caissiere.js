/**
 * Script de diagnostic complet pour identifier pourquoi les transactions
 * ne s'affichent pas pour la caissière
 */

const { MongoClient, ObjectId } = require('mongodb')

// Configuration - MODIFIER SELON VOTRE ENVIRONNEMENT
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/intech-stock'
const CAISSIERE_EMAIL = process.argv[2] || null // Passer l'email en argument: node diagnostic-caissiere.js email@example.com

async function diagnosticComplet() {
  const client = new MongoClient(MONGODB_URI)
  
  try {
    await client.connect()
    console.log('✅ Connecté à MongoDB\n')
    
    const db = client.db()
    
    // ÉTAPE 1 : Trouver la caissière
    console.log('='.repeat(80))
    console.log('ÉTAPE 1 : RECHERCHE DE LA CAISSIÈRE')
    console.log('='.repeat(80))
    
    let caissiere
    if (CAISSIERE_EMAIL) {
      caissiere = await db.collection('users').findOne({ 
        email: CAISSIERE_EMAIL,
        role: 'CAISSIERE_BOUTIQUE'
      })
    } else {
      // Trouver la première caissière
      caissiere = await db.collection('users').findOne({ role: 'CAISSIERE_BOUTIQUE' })
    }
    
    if (!caissiere) {
      console.log('❌ Aucune caissière trouvée')
      if (CAISSIERE_EMAIL) {
        console.log(`   Email recherché: ${CAISSIERE_EMAIL}`)
      }
      return
    }
    
    console.log(`✅ Caissière trouvée:`)
    console.log(`   Nom: ${caissiere.firstName} ${caissiere.lastName}`)
    console.log(`   Email: ${caissiere.email}`)
    console.log(`   Boutique ID: ${caissiere.boutiqueId || 'NULL'}`)
    console.log(`   Actif: ${caissiere.isActive !== false ? 'Oui' : 'Non'}\n`)
    
    if (!caissiere.boutiqueId) {
      console.log('❌ PROBLÈME: La caissière n\'a pas de boutiqueId assigné!')
      return
    }
    
    const boutiqueId = caissiere.boutiqueId
    const boutiqueIdObjectId = typeof boutiqueId === 'string' ? new ObjectId(boutiqueId) : boutiqueId
    
    // ÉTAPE 2 : Trouver la boutique
    console.log('='.repeat(80))
    console.log('ÉTAPE 2 : RECHERCHE DE LA BOUTIQUE')
    console.log('='.repeat(80))
    
    const boutique = await db.collection('boutiques').findOne({ _id: boutiqueIdObjectId })
    
    if (!boutique) {
      console.log(`❌ PROBLÈME: Boutique avec ID ${boutiqueId} non trouvée!`)
      return
    }
    
    console.log(`✅ Boutique trouvée:`)
    console.log(`   Nom: ${boutique.name}`)
    console.log(`   ID: ${boutique._id}`)
    console.log(`   Adresse: ${boutique.address || 'N/A'}\n`)
    
    // ÉTAPE 3 : Trouver tous les livreurs
    console.log('='.repeat(80))
    console.log('ÉTAPE 3 : ANALYSE DES LIVREURS')
    console.log('='.repeat(80))
    
    const allDeliveryPersons = await db.collection('users').find({ role: 'LIVREUR' }).toArray()
    console.log(`📦 Total livreurs dans le système: ${allDeliveryPersons.length}`)
    
    // Livreurs de cette boutique (avec ObjectId)
    const deliveryPersonsInBoutique = await db.collection('users').find({
      role: 'LIVREUR',
      boutiqueId: boutiqueIdObjectId
    }).toArray()
    
    console.log(`✅ Livreurs avec boutiqueId=${boutiqueId}: ${deliveryPersonsInBoutique.length}`)
    
    if (deliveryPersonsInBoutique.length > 0) {
      console.log(`\n   Détails:`)
      deliveryPersonsInBoutique.forEach(dp => {
        console.log(`   - ${dp.firstName} ${dp.lastName} (${dp._id})`)
        console.log(`     Actif: ${dp.isActive !== false ? 'Oui' : 'Non'}`)
        console.log(`     boutiqueId: ${dp.boutiqueId}`)
      })
    }
    
    // Livreurs avec d'autres boutiqueId ou NULL
    const otherDeliveryPersons = allDeliveryPersons.filter(dp => {
      const dpBoutiqueId = dp.boutiqueId?.toString()
      const targetBoutiqueId = boutiqueIdObjectId.toString()
      return dpBoutiqueId !== targetBoutiqueId
    })
    
    console.log(`\n⚠️  Livreurs avec un AUTRE boutiqueId ou NULL: ${otherDeliveryPersons.length}`)
    if (otherDeliveryPersons.length > 0) {
      otherDeliveryPersons.forEach(dp => {
        console.log(`   - ${dp.firstName} ${dp.lastName} (${dp._id})`)
        console.log(`     boutiqueId: ${dp.boutiqueId?.toString() || 'NULL'}`)
      })
    }
    
    // ÉTAPE 4 : Analyser les commandes
    console.log('\n' + '='.repeat(80))
    console.log('ÉTAPE 4 : ANALYSE DES COMMANDES')
    console.log('='.repeat(80))
    
    // Date d'aujourd'hui
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const endOfDay = new Date()
    endOfDay.setHours(23, 59, 59, 999)
    
    // Toutes les commandes de cette boutique (toutes dates)
    const allOrdersForBoutique = await db.collection('orders').find({
      boutiqueId: boutiqueIdObjectId
    }).toArray()
    
    console.log(`📦 Total commandes pour cette boutique (toutes dates): ${allOrdersForBoutique.length}`)
    
    // Commandes d'aujourd'hui
    const ordersToday = await db.collection('orders').find({
      boutiqueId: boutiqueIdObjectId,
      $or: [
        { createdAt: { $gte: today, $lte: endOfDay } },
        { deliveredAt: { $gte: today, $lte: endOfDay } },
        { paidAt: { $gte: today, $lte: endOfDay } }
      ]
    }).toArray()
    
    console.log(`📅 Commandes d'aujourd'hui: ${ordersToday.length}`)
    
    // Commandes avec livreurs assignés
    const ordersWithDeliveryPersons = allOrdersForBoutique.filter(o => o.assignedToId)
    console.log(`👤 Commandes avec livreur assigné: ${ordersWithDeliveryPersons.length}`)
    
    if (ordersWithDeliveryPersons.length > 0) {
      const assignedDeliveryPersonIds = [...new Set(ordersWithDeliveryPersons.map(o => o.assignedToId.toString()))]
      console.log(`\n   IDs des livreurs assignés aux commandes: ${assignedDeliveryPersonIds.length} uniques`)
      
      // Vérifier chaque livreur assigné
      console.log(`\n   Analyse des livreurs assignés:`)
      for (const dpId of assignedDeliveryPersonIds) {
        const dp = await db.collection('users').findOne({ 
          _id: new ObjectId(dpId),
          role: 'LIVREUR'
        })
        
        if (dp) {
          const dpBoutiqueId = dp.boutiqueId?.toString()
          const targetBoutiqueId = boutiqueIdObjectId.toString()
          const match = dpBoutiqueId === targetBoutiqueId
          
          const ordersForThisDP = ordersWithDeliveryPersons.filter(o => o.assignedToId.toString() === dpId)
          
          console.log(`\n   📦 ${dp.firstName} ${dp.lastName} (${dpId})`)
          console.log(`      boutiqueId actuel: ${dpBoutiqueId || 'NULL'}`)
          console.log(`      boutiqueId attendu: ${targetBoutiqueId}`)
          console.log(`      Correspond: ${match ? '✅ OUI' : '❌ NON'}`)
          console.log(`      Commandes assignées: ${ordersForThisDP.length}`)
          
          if (!match) {
            console.log(`      ⚠️  PROBLÈME: Ce livreur a ${ordersForThisDP.length} commandes mais le mauvais boutiqueId!`)
          }
        } else {
          console.log(`\n   ❌ Livreur ${dpId} non trouvé dans la base de données`)
        }
      }
    }
    
    // ÉTAPE 5 : Résumé et recommandations
    console.log('\n' + '='.repeat(80))
    console.log('ÉTAPE 5 : RÉSUMÉ ET RECOMMANDATIONS')
    console.log('='.repeat(80))
    
    const livreursActifs = deliveryPersonsInBoutique.filter(dp => dp.isActive !== false)
    const livreursAvecCommandes = new Set(ordersWithDeliveryPersons.map(o => o.assignedToId?.toString()).filter(Boolean))
    
    console.log(`\n📊 Résumé:`)
    console.log(`   - Boutique: ${boutique.name} (${boutique._id})`)
    console.log(`   - Livreurs dans la boutique: ${deliveryPersonsInBoutique.length}`)
    console.log(`   - Livreurs actifs: ${livreursActifs.length}`)
    console.log(`   - Commandes totales: ${allOrdersForBoutique.length}`)
    console.log(`   - Commandes avec livreur: ${ordersWithDeliveryPersons.length}`)
    console.log(`   - Livreurs uniques avec commandes: ${livreursAvecCommandes.size}`)
    
    // Vérifier si les livreurs avec commandes sont dans la liste
    let problemesTrouves = false
    
    for (const dpId of livreursAvecCommandes) {
      const dp = await db.collection('users').findOne({ _id: new ObjectId(dpId) })
      if (dp) {
        const dpBoutiqueId = dp.boutiqueId?.toString()
        const targetBoutiqueId = boutiqueIdObjectId.toString()
        
        if (dpBoutiqueId !== targetBoutiqueId) {
          problemesTrouves = true
          console.log(`\n❌ PROBLÈME DÉTECTÉ:`)
          console.log(`   Livreur: ${dp.firstName} ${dp.lastName} (${dpId})`)
          console.log(`   A ${ordersWithDeliveryPersons.filter(o => o.assignedToId.toString() === dpId).length} commandes`)
          console.log(`   Mais boutiqueId = ${dpBoutiqueId || 'NULL'} au lieu de ${targetBoutiqueId}`)
          console.log(`\n   SOLUTION:`)
          console.log(`   db.users.updateOne(`)
          console.log(`     { _id: ObjectId("${dpId}") },`)
          console.log(`     { $set: { boutiqueId: ObjectId("${targetBoutiqueId}") } }`)
          console.log(`   )`)
        }
      }
    }
    
    if (!problemesTrouves && livreursActifs.length === 0) {
      console.log(`\n⚠️  PROBLÈME: Aucun livreur actif trouvé pour cette boutique`)
      console.log(`   Les livreurs doivent avoir isActive !== false`)
    }
    
    if (!problemesTrouves && ordersWithDeliveryPersons.length === 0) {
      console.log(`\n⚠️  PROBLÈME: Aucune commande avec livreur assigné trouvée`)
      console.log(`   Les commandes doivent avoir un assignedToId`)
    }
    
    if (!problemesTrouves && livreursActifs.length > 0 && ordersWithDeliveryPersons.length > 0) {
      console.log(`\n✅ Tout semble correct!`)
      console.log(`   Vérifiez les dates de filtrage dans l'interface`)
    }
    
    console.log('\n' + '='.repeat(80))
    
  } catch (error) {
    console.error('❌ Erreur:', error)
  } finally {
    await client.close()
  }
}

diagnosticComplet()

