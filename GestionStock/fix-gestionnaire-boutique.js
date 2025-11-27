/**
 * Script pour réparer les problèmes du gestionnaire de boutique
 * 
 * Usage: node fix-gestionnaire-boutique.js
 */

const { MongoClient, ObjectId } = require('mongodb')

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/intech-stock'

async function fixGestionnaireBoutique() {
  console.log('🔧 Script de réparation - Gestionnaire de Boutique\n')
  
  const client = new MongoClient(MONGODB_URI)
  
  try {
    await client.connect()
    console.log('✅ Connecté à MongoDB\n')
    
    const db = client.db()
    
    // 1. Trouver la boutique Intech Gabon
    console.log('1️⃣ Recherche de la boutique "Intech Gabon"...')
    const intechBoutique = await db.collection('boutiques').findOne({
      name: /intech.*gabon/i
    })
    
    if (!intechBoutique) {
      console.error('❌ Boutique "Intech Gabon" introuvable!')
      console.log('   Créez d\'abord la boutique depuis l\'interface Admin.\n')
      return
    }
    
    console.log('✅ Boutique trouvée:', intechBoutique.name)
    console.log('   ID:', intechBoutique._id.toString())
    
    const boutiqueId = intechBoutique._id
    
    // 2. Trouver le gestionnaire de boutique sans boutique assignée
    console.log('\n2️⃣ Recherche des gestionnaires sans boutique...')
    const gestionnaires = await db.collection('users').find({
      role: 'GESTIONNAIRE_BOUTIQUE',
      $or: [
        { boutiqueId: null },
        { boutiqueId: { $exists: false } }
      ]
    }).toArray()
    
    if (gestionnaires.length === 0) {
      console.log('✅ Tous les gestionnaires ont une boutique assignée')
    } else {
      console.log(`⚠️  ${gestionnaires.length} gestionnaire(s) sans boutique trouvé(s):`)
      
      for (const gest of gestionnaires) {
        console.log(`\n   - ${gest.firstName} ${gest.lastName} (${gest.email})`)
        console.log('     Voulez-vous assigner Intech Gabon à ce gestionnaire ?')
        
        // Assigner automatiquement
        const result = await db.collection('users').updateOne(
          { _id: gest._id },
          {
            $set: {
              boutiqueId: boutiqueId,
              updatedAt: new Date()
            }
          }
        )
        
        if (result.modifiedCount > 0) {
          console.log('     ✅ Boutique assignée avec succès!')
        }
      }
    }
    
    // 3. Vérifier les livreurs
    console.log('\n3️⃣ Vérification des livreurs...')
    const livreursIntech = await db.collection('users').find({
      role: 'LIVREUR',
      boutiqueId: boutiqueId
    }).toArray()
    
    console.log(`✅ ${livreursIntech.length} livreur(s) assigné(s) à Intech Gabon`)
    livreursIntech.forEach((l, i) => {
      console.log(`   ${i + 1}. ${l.firstName} ${l.lastName}`)
    })
    
    // Vérifier les livreurs sans boutique
    const livreursSansBoutique = await db.collection('users').find({
      role: 'LIVREUR',
      $or: [
        { boutiqueId: null },
        { boutiqueId: { $exists: false } }
      ]
    }).toArray()
    
    if (livreursSansBoutique.length > 0) {
      console.log(`\n⚠️  ${livreursSansBoutique.length} livreur(s) sans boutique:`)
      livreursSansBoutique.forEach(l => {
        console.log(`   - ${l.firstName} ${l.lastName} (${l.email})`)
      })
      console.log('\n   💡 Assignez-les manuellement à Intech Gabon si nécessaire.')
    }
    
    // 4. Vérifier le stock
    console.log('\n4️⃣ Vérification du stock de la boutique...')
    const stockItems = await db.collection('stockItems').find({
      boutiqueId: boutiqueId
    }).toArray()
    
    console.log(`✅ ${stockItems.length} produit(s) dans le stock d'Intech Gabon`)
    
    if (stockItems.length === 0) {
      console.log('\n⚠️  Aucun produit dans le stock!')
      console.log('   💡 Affectez des produits depuis le warehouse:')
      console.log('      1. Connectez-vous en ADMIN ou GESTIONNAIRE_STOCK')
      console.log('      2. Allez sur /warehouse')
      console.log('      3. Cliquez sur un produit')
      console.log('      4. "Affecter à une boutique" → Intech Gabon')
    } else {
      // Afficher les 5 premiers
      for (let i = 0; i < Math.min(5, stockItems.length); i++) {
        const item = stockItems[i]
        const product = await db.collection('warehouseProducts').findOne({ _id: item.warehouseProductId })
        if (product) {
          console.log(`   ${i + 1}. ${product.name} - Qté: ${item.quantity}`)
        }
      }
      if (stockItems.length > 5) {
        console.log(`   ... et ${stockItems.length - 5} autres produits`)
      }
    }
    
    // 5. Vérifier les affectations
    console.log('\n5️⃣ Vérification des affectations...')
    const assignments = await db.collection('stockAssignments').find({
      boutiqueId: boutiqueId
    }).toArray()
    
    console.log(`✅ ${assignments.length} affectation(s) pour Intech Gabon`)
    
    // 6. Vérifier les commandes
    console.log('\n6️⃣ Vérification des commandes...')
    const orders = await db.collection('orders').find({
      boutiqueId: boutiqueId
    }).toArray()
    
    console.log(`✅ ${orders.length} commande(s) pour Intech Gabon`)
    
    // Résumé final
    console.log('\n' + '='.repeat(60))
    console.log('📊 RÉSUMÉ')
    console.log('='.repeat(60))
    console.log(`Boutique: ${intechBoutique.name}`)
    console.log(`ID: ${boutiqueId.toString()}`)
    console.log(`Gestionnaires assignés: ${gestionnaires.length > 0 ? '✅' : '⚠️'}`)
    console.log(`Livreurs: ${livreursIntech.length}`)
    console.log(`Produits en stock: ${stockItems.length}`)
    console.log(`Affectations: ${assignments.length}`)
    console.log(`Commandes: ${orders.length}`)
    console.log('='.repeat(60))
    
    if (gestionnaires.length > 0) {
      console.log('\n⚠️  IMPORTANT:')
      console.log('   Le(s) gestionnaire(s) doit/doivent se RECONNECTER')
      console.log('   pour que le nouveau boutiqueId soit inclus dans le token!')
    }
    
    console.log('\n✅ Script terminé!\n')
    
  } catch (error) {
    console.error('\n❌ Erreur:', error.message)
    console.error(error)
  } finally {
    await client.close()
  }
}

fixGestionnaireBoutique()

