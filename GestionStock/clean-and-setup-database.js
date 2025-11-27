const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');

async function cleanAndSetupDatabase() {
  console.log('🧹 Nettoyage complet et configuration de la base de données...\n');
  
  try {
    // Connexion à MongoDB
    const client = new MongoClient(process.env.DATABASE_URL || 'mongodb://localhost:27017/intech-stock');
    await client.connect();
    console.log('✅ Connexion MongoDB réussie');
    
    const db = client.db();
    
    // 1. SUPPRIMER TOUTES LES COLLECTIONS EXISTANTES
    console.log('\n🗑️  Suppression de toutes les collections existantes...');
    const collections = await db.listCollections().toArray();
    
    for (const collection of collections) {
      await db.collection(collection.name).drop();
      console.log(`  ✅ Collection '${collection.name}' supprimée`);
    }
    
    // 2. CRÉER LES COLLECTIONS ESSENTIELLES
    console.log('\n📁 Création des collections essentielles...');
    
    // Collections principales
    await db.createCollection('users');
    await db.createCollection('boutiques');
    await db.createCollection('categories');
    await db.createCollection('warehouseProducts');
    await db.createCollection('stockItems');
    await db.createCollection('stockAssignments');
    await db.createCollection('deliveries');
    await db.createCollection('deliveryItems');
    await db.createCollection('clients');
    await db.createCollection('orders');
    await db.createCollection('orderItems');
    await db.createCollection('orderStatusHistories');
    await db.createCollection('deliveryPersonStocks');
    await db.createCollection('replenishmentRequests');
    await db.createCollection('productReturns');
    await db.createCollection('notifications');
    await db.createCollection('payments');
    await db.createCollection('commissions');
    await db.createCollection('deliveryPricings');
    await db.createCollection('cashierSessions');
    await db.createCollection('financialReports');
    await db.createCollection('deliveryValidations');
    await db.createCollection('whatsappMessages');
    await db.createCollection('whatsappResponses');
    await db.createCollection('whatsappClients');
    await db.createCollection('whatsappGroups');
    
    console.log('✅ 25 collections créées');
    
    // 3. CRÉER LES DONNÉES DE TEST ESSENTIELLES
    console.log('\n👥 Création des utilisateurs de test...');
    
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    // Utilisateurs essentiels
    const users = [
      {
        _id: new (require('mongodb').ObjectId)(),
        firstName: 'Admin',
        lastName: 'Système',
        email: 'admin@example.com',
        password: hashedPassword,
        role: 'ADMIN',
        boutiqueId: null,
        phone: '+241123456789',
        address: 'Libreville',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new (require('mongodb').ObjectId)(),
        firstName: 'Manager',
        lastName: 'Stock',
        email: 'stock@example.com',
        password: hashedPassword,
        role: 'GESTIONNAIRE_STOCK',
        boutiqueId: null,
        phone: '+241123456790',
        address: 'Libreville',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new (require('mongodb').ObjectId)(),
        firstName: 'Manager',
        lastName: 'Boutique',
        email: 'boutique@example.com',
        password: hashedPassword,
        role: 'GESTIONNAIRE_BOUTIQUE',
        boutiqueId: null,
        phone: '+241123456791',
        address: 'Libreville',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new (require('mongodb').ObjectId)(),
        firstName: 'Livreur',
        lastName: 'Test',
        email: 'livreur@example.com',
        password: hashedPassword,
        role: 'LIVREUR',
        boutiqueId: null,
        phone: '+241123456792',
        address: 'Libreville',
        licenseNumber: 'LIC123456',
        vehicleType: 'MOTO',
        vehiclePlate: 'AB123CD',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new (require('mongodb').ObjectId)(),
        firstName: 'Caissière',
        lastName: 'Test',
        email: 'caissiere@example.com',
        password: hashedPassword,
        role: 'CAISSIERE_CENTRALE',
        boutiqueId: null,
        phone: '+241123456793',
        address: 'Libreville',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
    
    await db.collection('users').insertMany(users);
    console.log(`✅ ${users.length} utilisateurs créés`);
    
    // 4. CRÉER LES CATÉGORIES DE TEST
    console.log('\n📋 Création des catégories de test...');
    
    const categories = [
      {
        _id: new (require('mongodb').ObjectId)(),
        name: 'Électronique',
        description: 'Appareils électroniques et gadgets',
        boutiqueId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new (require('mongodb').ObjectId)(),
        name: 'Vêtements',
        description: 'Habits et accessoires',
        boutiqueId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new (require('mongodb').ObjectId)(),
        name: 'Alimentation',
        description: 'Produits alimentaires',
        boutiqueId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new (require('mongodb').ObjectId)(),
        name: 'Maison & Jardin',
        description: 'Articles pour la maison et le jardin',
        boutiqueId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new (require('mongodb').ObjectId)(),
        name: 'Sport & Loisirs',
        description: 'Équipements sportifs et loisirs',
        boutiqueId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
    
    await db.collection('categories').insertMany(categories);
    console.log(`✅ ${categories.length} catégories créées`);
    
    // 5. CRÉER LES BOUTIQUES DE TEST
    console.log('\n🏪 Création des boutiques de test...');
    
    const boutiques = [
      {
        _id: new (require('mongodb').ObjectId)(),
        name: 'Boutique Centre',
        address: 'Centre-ville, Libreville',
        phone: '+241123456700',
        email: 'centre@boutique.com',
        managerId: users[2]._id, // Manager Boutique
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new (require('mongodb').ObjectId)(),
        name: 'Boutique Quartier',
        address: 'Quartier résidentiel, Libreville',
        phone: '+241123456701',
        email: 'quartier@boutique.com',
        managerId: null,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
    
    await db.collection('boutiques').insertMany(boutiques);
    console.log(`✅ ${boutiques.length} boutiques créées`);
    
    // 6. CRÉER LES PRODUITS DE TEST
    console.log('\n📦 Création des produits de test...');
    
    const products = [
      {
        _id: new (require('mongodb').ObjectId)(),
        name: 'Smartphone Samsung',
        description: 'Smartphone Android dernière génération',
        price: 150000,
        categoryId: categories[0]._id, // Électronique
        sku: 'SMARTPHONE-001',
        unit: 'PIECE',
        minStock: 5,
        maxStock: 50,
        currentStock: 25,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new (require('mongodb').ObjectId)(),
        name: 'Ordinateur Portable',
        description: 'Laptop pour bureau et gaming',
        price: 450000,
        categoryId: categories[0]._id, // Électronique
        sku: 'LAPTOP-001',
        unit: 'PIECE',
        minStock: 2,
        maxStock: 20,
        currentStock: 8,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new (require('mongodb').ObjectId)(),
        name: 'T-shirt Homme',
        description: 'T-shirt en coton 100%',
        price: 15000,
        categoryId: categories[1]._id, // Vêtements
        sku: 'TSHIRT-001',
        unit: 'PIECE',
        minStock: 10,
        maxStock: 100,
        currentStock: 45,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new (require('mongodb').ObjectId)(),
        name: 'Riz Basmati',
        description: 'Riz parfumé de qualité supérieure',
        price: 2500,
        categoryId: categories[2]._id, // Alimentation
        sku: 'RIZ-001',
        unit: 'KG',
        minStock: 50,
        maxStock: 500,
        currentStock: 200,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new (require('mongodb').ObjectId)(),
        name: 'Ballon de Football',
        description: 'Ballon officiel FIFA',
        price: 25000,
        categoryId: categories[4]._id, // Sport & Loisirs
        sku: 'BALLON-001',
        unit: 'PIECE',
        minStock: 5,
        maxStock: 50,
        currentStock: 15,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
    
    await db.collection('warehouseProducts').insertMany(products);
    console.log(`✅ ${products.length} produits créés`);
    
    // 7. CRÉER QUELQUES CLIENTS DE TEST
    console.log('\n👤 Création des clients de test...');
    
    const clients = [
      {
        _id: new (require('mongodb').ObjectId)(),
        firstName: 'Jean',
        lastName: 'Client',
        email: 'jean@client.com',
        phone: '+241987654321',
        address: 'Libreville, Gabon',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new (require('mongodb').ObjectId)(),
        firstName: 'Marie',
        lastName: 'Acheteuse',
        email: 'marie@client.com',
        phone: '+241987654322',
        address: 'Port-Gentil, Gabon',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
    
    await db.collection('clients').insertMany(clients);
    console.log(`✅ ${clients.length} clients créés`);
    
    // 8. VÉRIFICATION FINALE
    console.log('\n📊 Vérification finale de la base de données...');
    
    const finalCollections = await db.listCollections().toArray();
    console.log(`📁 Collections créées: ${finalCollections.length}`);
    
    for (const collection of finalCollections) {
      const count = await db.collection(collection.name).countDocuments();
      console.log(`  📄 ${collection.name}: ${count} documents`);
    }
    
    await client.close();
    console.log('\n🎉 Base de données nettoyée et configurée avec succès !');
    console.log('\n📋 Données de test créées :');
    console.log('  👥 5 utilisateurs (admin, stock, boutique, livreur, caissière)');
    console.log('  🏪 2 boutiques');
    console.log('  📋 5 catégories');
    console.log('  📦 5 produits');
    console.log('  👤 2 clients');
    console.log('\n🔑 Identifiants de connexion :');
    console.log('  📧 admin@example.com / admin123');
    console.log('  📧 stock@example.com / admin123');
    console.log('  📧 boutique@example.com / admin123');
    console.log('  📧 livreur@example.com / admin123');
    console.log('  📧 caissiere@example.com / admin123');
    
  } catch (error) {
    console.error('❌ Erreur:', error.message);
  }
}

cleanAndSetupDatabase();
