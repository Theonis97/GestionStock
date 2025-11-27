/**
 * CORRECTION IMMÉDIATE - Corrige tous les livreurs de la boutique Intech
 * 
 * Ce script corrige DIRECTEMENT dans MongoDB sans API
 * 
 * Usage: node fix-boutiqueid-now.js
 */

const { MongoClient, ObjectId } = require('mongodb')

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/intech-stock'
const BOUTIQUE_ID = '6903ef549fa237ea24a6976f'

async function fixNow() {
  let client
  
  try {
    console.log('🔧 CORRECTION IMMÉDIATE - Boutique Intech\n')
    console.log('='.repeat(60))
    
    client = new MongoClient(MONGODB_URI)
    await client.connect()
    console.log('✅ Connecté à MongoDB\n')
    
    const db = client.db()
    const boutiqueIdObjectId = new ObjectId(BOUTIQUE_ID)
    
    // ============================================
    // ÉTAPE 1 : Trouver tous les livreurs
    // ============================================
    console.log('📋 ÉTAPE 1: Trouver tous les livreurs\n')
    const tousLivreurs = await db.collection('users').find({ role: 'LIVREUR' }).toArray()
    console.log(`📊 ${tousLivreurs.length} livreur(s) trouvé(s)\n`)
    
    // ============================================
    // ÉTAPE 2 : Trouver les commandes de la boutique
    // ============================================
    console.log('📋 ÉTAPE 2: Commandes de la boutique Intech\n')
    const commandesBoutique = await db.collection('orders').find({
      boutiqueId: boutiqueIdObjectId,
      assignedToId: { $ne: null }
    }).toArray()
    
    console.log(`📦 ${commandesBoutique.length} commande(s) de la boutique avec livreurs assignés\n`)
    
    // ============================================
    // ÉTAPE 3 : Identifier les livreurs à corriger
    // ============================================
    console.log('📋 ÉTAPE 3: Identification des livreurs à corriger\n')
    const livreursIds = [...new Set(commandesBoutique.map(c => c.assignedToId.toString()))]
    console.log(`👥 ${livreursIds.length} livreur(s) unique(s) à vérifier\n`)
    
    let corrections = 0
    let dejaBons = 0
    
    // ============================================
    // ÉTAPE 4 : CORRECTION MASSIVE
    // ============================================
    console.log('📋 ÉTAPE 4: CORRECTION EN COURS...\n')
    
    for (const livreurId of livreursIds) {
      const livreur = await db.collection('users').findOne({
        _id: new ObjectId(livreurId),
        role: 'LIVREUR'
      })
      
      if (!livreur) {
        console.log(`⚠️  Livreur ${livreurId} non trouvé`)
        continue
      }
      
      const currentBoutiqueId = livreur.boutiqueId?.toString()
      
      if (currentBoutiqueId !== BOUTIQUE_ID) {
        // CORRECTION
        await db.collection('users').updateOne(
          { _id: new ObjectId(livreurId) },
          { 
            $set: { 
              boutiqueId: boutiqueIdObjectId,
              updatedAt: new Date()
            } 
          }
        )
        
        console.log(`✅ CORRIGÉ: ${livreur.firstName} ${livreur.lastName}`)
        console.log(`   Ancien: ${currentBoutiqueId || 'NULL'}`)
        console.log(`   Nouveau: ${BOUTIQUE_ID}`)
        console.log('')
        
        corrections++
      } else {
        console.log(`✓ OK: ${livreur.firstName} ${livreur.lastName} (déjà bon)`)
        dejaBons++
      }
    }
    
    console.log('\n' + '='.repeat(60))
    console.log('📊 RÉSULTATS DE LA CORRECTION')
    console.log('='.repeat(60))
    console.log(`✅ ${corrections} livreur(s) corrigé(s)`)
    console.log(`✓ ${dejaBons} livreur(s) déjà correct(s)`)
    console.log(`📦 ${commandesBoutique.length} commande(s) concernée(s)`)
    console.log('')
    
    // ============================================
    // ÉTAPE 5 : VÉRIFICATION POST-CORRECTION
    // ============================================
    console.log('📋 ÉTAPE 5: VÉRIFICATION POST-CORRECTION\n')
    
    const livreursCorrectsApres = await db.collection('users').find({
      role: 'LIVREUR',
      boutiqueId: boutiqueIdObjectId
    }).toArray()
    
    console.log(`✅ ${livreursCorrectsApres.length} livreur(s) avec le bon boutiqueId maintenant:\n`)
    
    livreursCorrectsApres.forEach(l => {
      console.log(`   ✅ ${l.firstName} ${l.lastName}`)
    })
    
    console.log('\n' + '='.repeat(60))
    console.log('🎉 CORRECTION TERMINÉE !')
    console.log('='.repeat(60))
    console.log('\n🔄 Redémarrez le serveur maintenant:')
    console.log('   npm run dev')
    console.log('\nPuis rafraîchissez le dashboard de la caissière (F5)')
    console.log('')
    
  } catch (error) {
    console.error('❌ ERREUR:', error)
  } finally {
    if (client) {
      await client.close()
    }
  }
}

// Exécuter
fixNow().catch(console.error)

