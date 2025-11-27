// Test de création directe dans MongoDB

const { MongoClient, ObjectId } = require('mongodb');

const uri = process.env.DATABASE_URL || 'mongodb://localhost:27017/intech-stock?directConnection=true';

async function testMongoDBClient() {
  console.log('🔌 Connexion à MongoDB...');
  console.log('URI:', uri);
  
  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    console.log('✅ Connecté à MongoDB\n');
    
    const db = client.db('intech-stock');
    const clientsCollection = db.collection('clients');
    
    // Test 1: Compter les clients
    const count = await clientsCollection.countDocuments();
    console.log(`📊 Nombre de clients: ${count}\n`);
    
    // Test 2: Créer un client test
    const testClient = {
      _id: new ObjectId(),
      firstName: 'Test',
      lastName: 'WhatsApp',
      email: '',
      phone: '+237690999999',
      address: 'Test address',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    console.log('📝 Création d\'un client test...');
    const result = await clientsCollection.insertOne(testClient);
    console.log('✅ Client créé avec ID:', result.insertedId.toString());
    
    // Test 3: Vérifier le client créé
    const foundClient = await clientsCollection.findOne({ _id: result.insertedId });
    console.log('\n📋 Client trouvé:');
    console.log(JSON.stringify(foundClient, null, 2));
    
    // Nettoyage
    await clientsCollection.deleteOne({ _id: result.insertedId });
    console.log('\n🧹 Client test supprimé');
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await client.close();
    console.log('\n🔌 Connexion fermée');
  }
}

testMongoDBClient();

