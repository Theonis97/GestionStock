// Vérifier si une boutique existe avec un boutiquePhone

const { MongoClient } = require('mongodb');

const uri = process.env.DATABASE_URL || 'mongodb://localhost:27017/intech-stock?directConnection=true';

async function checkBoutique() {
  console.log('🔌 Connexion à MongoDB...\n');
  
  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    const db = client.db('intech-stock');
    const boutiques = db.collection('boutiques');
    
    // Lister toutes les boutiques
    const allBoutiques = await boutiques.find({}).toArray();
    console.log(`📊 Nombre total de boutiques: ${allBoutiques.length}\n`);
    
    if (allBoutiques.length === 0) {
      console.log('❌ Aucune boutique trouvée dans la base de données !');
      console.log('💡 Créez une boutique via l\'interface web first\n');
    } else {
      console.log('📋 Liste des boutiques:\n');
      allBoutiques.forEach((boutique, i) => {
        console.log(`${i + 1}. ${boutique.name}`);
        console.log(`   ID: ${boutique._id}`);
        console.log(`   Phone: ${boutique.phone || 'N/A'}`);
        console.log(`   boutiquePhone: ${boutique.boutiquePhone || '❌ MANQUANT'}`);
        console.log(`   Adresse: ${boutique.address || 'N/A'}`);
        console.log('');
      });
      
      // Vérifier si une boutique a boutiquePhone
      const withBoutiquePhone = allBoutiques.filter(b => b.boutiquePhone);
      
      if (withBoutiquePhone.length === 0) {
        console.log('⚠️  PROBLÈME: Aucune boutique n\'a de champ "boutiquePhone"');
        console.log('💡 Solution: Ajoutez un boutiquePhone à au moins une boutique\n');
      } else {
        console.log(`✅ ${withBoutiquePhone.length} boutique(s) avec boutiquePhone\n`);
      }
    }
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await client.close();
  }
}

checkBoutique();

