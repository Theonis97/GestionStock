// Script de migration pour ajouter le champ boutiquePhone aux boutiques existantes
const { MongoClient } = require('mongodb')

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017'
const DB_NAME = 'intech-stock'

async function migrateBoutiques() {
  const client = new MongoClient(MONGODB_URI)
  
  try {
    await client.connect()
    console.log('✅ Connecté à MongoDB')
    
    const db = client.db(DB_NAME)
    const boutiquesCollection = db.collection('boutiques')
    
    // Récupérer toutes les boutiques
    const boutiques = await boutiquesCollection.find({}).toArray()
    console.log(`📊 ${boutiques.length} boutiques trouvées`)
    
    let updated = 0
    
    for (const boutique of boutiques) {
      // Si boutiquePhone n'existe pas, utiliser le phone existant
      if (!boutique.boutiquePhone && boutique.phone) {
        await boutiquesCollection.updateOne(
          { _id: boutique._id },
          { 
            $set: { 
              boutiquePhone: boutique.phone,
              updatedAt: new Date()
            } 
          }
        )
        updated++
        console.log(`✅ Boutique "${boutique.name}" mise à jour avec boutiquePhone: ${boutique.phone}`)
      } else if (!boutique.boutiquePhone && !boutique.phone) {
        console.log(`⚠️  Boutique "${boutique.name}" n'a ni phone ni boutiquePhone`)
      } else {
        console.log(`ℹ️  Boutique "${boutique.name}" a déjà boutiquePhone: ${boutique.boutiquePhone}`)
      }
    }
    
    console.log(`\n🎉 Migration terminée ! ${updated} boutiques mises à jour`)
    
    // Vérifier le résultat
    const updatedBoutiques = await boutiquesCollection.find({ boutiquePhone: { $exists: true } }).toArray()
    console.log(`📈 ${updatedBoutiques.length} boutiques ont maintenant un numéro WhatsApp`)
    
  } catch (error) {
    console.error('❌ Erreur lors de la migration:', error)
  } finally {
    await client.close()
    console.log('🔌 Connexion fermée')
  }
}

// Exécuter la migration
migrateBoutiques()
