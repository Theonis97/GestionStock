const { PrismaClient: SQLitePrismaClient } = require('@prisma/client');
const { PrismaClient: MongoDBPrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

// Configuration pour SQLite (ancienne base)
const sqliteConfig = {
  datasources: {
    db: {
      url: "file:./dev.db"
    }
  }
};

// Configuration pour MongoDB (nouvelle base)
const mongodbConfig = {
  datasources: {
    db: {
      url: process.env.DATABASE_URL || "mongodb://localhost:27017/intech-stock"
    }
  }
};

async function migrateData() {
  console.log('🚀 Début de la migration SQLite vers MongoDB...');
  
  try {
    // Vérifier si MongoDB est accessible
    console.log('📡 Test de connexion MongoDB...');
    const mongodbClient = new MongoDBPrismaClient(mongodbConfig);
    await mongodbClient.$connect();
    console.log('✅ Connexion MongoDB réussie');
    
    // Vérifier si SQLite existe
    const sqlitePath = path.join(__dirname, 'prisma', 'dev.db');
    if (!fs.existsSync(sqlitePath)) {
      console.log('⚠️  Aucune base SQLite trouvée. Migration ignorée.');
      return;
    }
    
    console.log('📡 Connexion à SQLite...');
    const sqliteClient = new SQLitePrismaClient(sqliteConfig);
    await sqliteClient.$connect();
    console.log('✅ Connexion SQLite réussie');
    
    // Migrer les données par ordre de dépendance
    console.log('📦 Migration des catégories...');
    const categories = await sqliteClient.category.findMany();
    for (const category of categories) {
      await mongodbClient.category.create({
        data: {
          id: category.id,
          name: category.name,
          description: category.description,
          boutiqueId: category.boutiqueId,
          createdAt: category.createdAt,
          updatedAt: category.updatedAt
        }
      });
    }
    
    console.log('👥 Migration des utilisateurs...');
    const users = await sqliteClient.user.findMany();
    for (const user of users) {
      await mongodbClient.user.create({
        data: {
          id: user.id,
          email: user.email,
          password: user.password,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone,
          role: user.role,
          isActive: user.isActive,
          boutiqueId: user.boutiqueId,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
          licenseNumber: user.licenseNumber,
          vehiclePlate: user.vehiclePlate,
          vehicleType: user.vehicleType
        }
      });
    }
    
    console.log('🏪 Migration des boutiques...');
    const boutiques = await sqliteClient.boutique.findMany();
    for (const boutique of boutiques) {
      await mongodbClient.boutique.create({
        data: {
          id: boutique.id,
          name: boutique.name,
          email: boutique.email,
          address: boutique.address,
          phone: boutique.phone,
          description: boutique.description,
          isActive: boutique.isActive,
          createdAt: boutique.createdAt,
          updatedAt: boutique.updatedAt
        }
      });
    }
    
    console.log('📦 Migration des produits d\'entrepôt...');
    const warehouseProducts = await sqliteClient.warehouseProduct.findMany();
    for (const product of warehouseProducts) {
      await mongodbClient.warehouseProduct.create({
        data: {
          id: product.id,
          name: product.name,
          description: product.description,
          unit: product.unit,
          imageUrl: product.imageUrl,
          price: product.price,
          currentStock: product.currentStock,
          minStock: product.minStock,
          maxStock: product.maxStock,
          numberOfCartons: product.numberOfCartons,
          piecesPerCarton: product.piecesPerCarton,
          categoryId: product.categoryId,
          createdAt: product.createdAt,
          updatedAt: product.updatedAt
        }
      });
    }
    
    console.log('👤 Migration des clients...');
    const clients = await sqliteClient.client.findMany();
    for (const client of clients) {
      await mongodbClient.client.create({
        data: {
          id: client.id,
          firstName: client.firstName,
          lastName: client.lastName,
          email: client.email,
          phone: client.phone,
          address: client.address,
          isActive: client.isActive,
          createdAt: client.createdAt,
          updatedAt: client.updatedAt
        }
      });
    }
    
    console.log('📋 Migration des commandes...');
    const orders = await sqliteClient.order.findMany();
    for (const order of orders) {
      await mongodbClient.order.create({
        data: {
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          totalAmount: order.totalAmount,
          notes: order.notes,
          deliveryAddress: order.deliveryAddress,
          deliveryNotes: order.deliveryNotes,
          requestedAt: order.requestedAt,
          confirmedAt: order.confirmedAt,
          preparingAt: order.preparingAt,
          readyAt: order.readyAt,
          pickedUpAt: order.pickedUpAt,
          deliveredAt: order.deliveredAt,
          paidAt: order.paidAt,
          closedAt: order.closedAt,
          cancelledAt: order.cancelledAt,
          cancellationReason: order.cancellationReason,
          source: order.source,
          whatsappMessageId: order.whatsappMessageId,
          clientId: order.clientId,
          boutiqueId: order.boutiqueId,
          assignedToId: order.assignedToId,
          createdAt: order.createdAt,
          updatedAt: order.updatedAt
        }
      });
    }
    
    console.log('✅ Migration terminée avec succès !');
    
  } catch (error) {
    console.error('❌ Erreur lors de la migration:', error);
  } finally {
    // Fermer les connexions
    await sqliteClient?.$disconnect();
    await mongodbClient?.$disconnect();
  }
}

// Exécuter la migration
migrateData();
