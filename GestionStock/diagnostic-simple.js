/**
 * DIAGNOSTIC SIMPLE - Voir exactement ce qui se passe
 * 
 * Usage: node diagnostic-simple.js
 */

const { MongoClient, ObjectId } = require('mongodb')

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/intech-stock'
const BOUTIQUE_ID = '6903ef549fa237ea24a6976f'

async function diagnostic() {
  let client
  
  try {
    console.log('🔍 DIAGNOSTIC SIMPLE\n')
    
    // Connexion
    console.log('1️⃣ Connexion à MongoDB...')
    client = new MongoClient(MONGODB_URI)
    await client.connect()
    console.log('   ✅ Connecté\n')
    
    const db = client.db()
    const boutiqueIdObjectId = new ObjectId(BOUTIQUE_ID)
    
    // 2. Vérifier la boutique
    console.log('2️⃣ Vérification de la boutique...')
    const boutique = await db.collection('boutiques').findOne({ _id: boutiqueIdObjectId })
    if (boutique) {
      console.log(`   ✅ Boutique: ${boutique.name}\n`)
    } else {
      console.log(`   ❌ Boutique ${BOUTIQUE_ID} non trouvée!\n`)
      return
    }
    
    // 3. TOUS les livreurs
    console.log('3️⃣ TOUS les livreurs dans le système:')
    const tousLivreurs = await db.collection('users').find({ role: 'LIVREUR' }).toArray()
    console.log(`   Total: ${tousLivreurs.length} livreur(s)\n`)
    
    tousLivreurs.forEach((l, i) => {
      const boutiqueIdStr = l.boutiqueId?.toString() || 'NULL'
      const match = boutiqueIdStr === BOUTIQUE_ID ? '✅' : '❌'
      console.log(`   ${match} ${i+1}. ${l.firstName} ${l.lastName}`)
      console.log(`      ID: ${l._id}`)
      console.log(`      boutiqueId: ${boutiqueIdStr}`)
      console.log(`      Email: ${l.email || 'N/A'}`)
      console.log('')
    })
    
    // 4. Livreurs avec le BON boutiqueId
    console.log('4️⃣ Livreurs avec le BON boutiqueId (6903ef549fa237ea24a6976f):')
    const livreursBons = await db.collection('users').find({
      role: 'LIVREUR',
      boutiqueId: boutiqueIdObjectId
    }).toArray()
    
    if (livreursBons.length === 0) {
      console.log('   ❌ AUCUN livreur avec le bon boutiqueId!')
      console.log('   👉 C\'EST LE PROBLÈME!\n')
    } else {
      console.log(`   ✅ ${livreursBons.length} livreur(s):\n`)
      livreursBons.forEach(l => {
        console.log(`      ✅ ${l.firstName} ${l.lastName}`)
      })
      console.log('')
    }
    
    // 5. Commandes de la boutique avec livreurs
    console.log('5️⃣ Commandes de la boutique avec livreurs assignés:')
    const commandes = await db.collection('orders').find({
      boutiqueId: boutiqueIdObjectId,
      assignedToId: { $ne: null }
    }).toArray()
    
    console.log(`   Total: ${commandes.length} commande(s)\n`)
    
    if (commandes.length > 0) {
      // Grouper par livreur
      const parLivreur = {}
      commandes.forEach(c => {
        const livreurId = c.assignedToId.toString()
        if (!parLivreur[livreurId]) {
          parLivreur[livreurId] = []
        }
        parLivreur[livreurId].push(c)
      })
      
      console.log('   Répartition par livreur:')
      for (const [livreurId, cmds] of Object.entries(parLivreur)) {
        const livreur = await db.collection('users').findOne({ _id: new ObjectId(livreurId) })
        if (livreur) {
          const boutiqueIdStr = livreur.boutiqueId?.toString() || 'NULL'
          const match = boutiqueIdStr === BOUTIQUE_ID ? '✅' : '❌'
          console.log(`\n   ${match} ${livreur.firstName} ${livreur.lastName}:`)
          console.log(`      boutiqueId: ${boutiqueIdStr}`)
          console.log(`      Commandes: ${cmds.length}`)
          
          if (boutiqueIdStr !== BOUTIQUE_ID) {
            console.log(`      ⚠️  DOIT ÊTRE CORRIGÉ!`)
          }
        }
      }
    }
    
    console.log('\n' + '='.repeat(60))
    console.log('📊 RÉSUMÉ')
    console.log('='.repeat(60))
    
    if (livreursBons.length === 0 && commandes.length > 0) {
      console.log('\n❌ PROBLÈME IDENTIFIÉ:')
      console.log('   - Il y a des commandes avec des livreurs')
      console.log('   - MAIS aucun livreur n\'a le bon boutiqueId')
      console.log('\n💡 SOLUTION:')
      console.log('   1. Exécutez: node fix-boutiqueid-now.js')
      console.log('   2. Redémarrez le serveur: npm run dev')
      console.log('   3. Rafraîchissez le dashboard (F5)')
    } else if (livreursBons.length > 0 && commandes.length > 0) {
      console.log('\n✅ Données OK!')
      console.log('   - Les livreurs ont le bon boutiqueId')
      console.log('   - Les commandes existent')
      console.log('\n💡 Si le dashboard est vide:')
      console.log('   1. Redémarrez le serveur: npm run dev')
      console.log('   2. Videz le cache navigateur (Ctrl+Shift+Delete)')
      console.log('   3. Rafraîchissez le dashboard (F5)')
    } else if (commandes.length === 0) {
      console.log('\n⚠️  Aucune commande trouvée')
      console.log('   - Vérifiez que des commandes existent pour cette boutique')
      console.log('   - Vérifiez que des livreurs sont assignés')
    } else {
      console.log('\n⚠️  Situation inhabituelle')
      console.log('   - Vérifiez les données manuellement')
    }
    
    console.log('')
    
  } catch (error) {
    console.error('\n❌ ERREUR:', error.message)
    console.error('\n💡 Vérifiez:')
    console.error('   - MongoDB est démarré')
    console.error('   - L\'URI MongoDB est correcte')
    console.error('   - Vous avez les permissions')
  } finally {
    if (client) {
      await client.close()
    }
  }
}

diagnostic().catch(console.error)

