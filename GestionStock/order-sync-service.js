// Script de synchronisation manuelle des commandes WhatsApp vers l'application de stock
const fetch = require('node-fetch');

class OrderSyncService {
  constructor() {
    this.botApiUrl = 'http://localhost:3000';
    this.stockAppUrl = 'http://localhost:3003';
    this.apiKey = 'supersecret123';
  }

  // Synchroniser toutes les commandes WhatsApp
  async syncAllOrders() {
    try {
      console.log('🔄 Début de la synchronisation des commandes...');
      
      // Récupérer toutes les commandes du bot
      const response = await fetch(`${this.botApiUrl}/api/orders`, {
        headers: {
          'Accept': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Erreur lors de la récupération des commandes');
      }
      
      const orders = data.data;
      console.log(`📦 ${orders.length} commandes trouvées dans le bot`);
      
      let syncedCount = 0;
      let errorCount = 0;
      
      // Synchroniser chaque commande
      for (const order of orders) {
        try {
          const syncResult = await this.syncSingleOrder(order);
          if (syncResult.success) {
            syncedCount++;
            console.log(`✅ Commande ${order._id.substring(0, 8)} synchronisée`);
          } else {
            errorCount++;
            console.log(`❌ Erreur sync commande ${order._id.substring(0, 8)}: ${syncResult.error}`);
          }
        } catch (error) {
          errorCount++;
          console.log(`❌ Erreur sync commande ${order._id.substring(0, 8)}: ${error.message}`);
        }
      }
      
      console.log(`\n📊 Résultat de la synchronisation:`);
      console.log(`✅ ${syncedCount} commandes synchronisées`);
      console.log(`❌ ${errorCount} erreurs`);
      
      return {
        success: true,
        synced: syncedCount,
        errors: errorCount,
        total: orders.length
      };
      
    } catch (error) {
      console.error('❌ Erreur lors de la synchronisation:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Synchroniser une commande individuelle
  async syncSingleOrder(order) {
    try {
      const orderData = {
        clientPhone: order.clientPhone,
        boutiquePhone: order.boutiquePhone,
        items: order.items.map(item => ({
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice
        })),
        deliveryAddress: order.deliveryAddress,
        source: 'WHATSAPP',
        orderNumber: order._id,
        status: 'REQUESTED',
        createdAt: order.createdAt
      };
      
      const response = await fetch(`${this.stockAppUrl}/api/deliveries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderData)
      });
      
      if (response.ok) {
        return { success: true };
      } else {
        const errorData = await response.json();
        return { 
          success: false, 
          error: errorData.error || `HTTP ${response.status}` 
        };
      }
      
    } catch (error) {
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  // Vérifier la connectivité
  async checkConnectivity() {
    console.log('🔍 Vérification de la connectivité...');
    
    // Vérifier le bot
    try {
      const botResponse = await fetch(`${this.botApiUrl}/api/orders`);
      console.log(`✅ Bot WhatsApp: ${botResponse.ok ? 'Accessible' : 'Inaccessible'}`);
    } catch (error) {
      console.log(`❌ Bot WhatsApp: Inaccessible (${error.message})`);
    }
    
    // Vérifier l'app de stock
    try {
      const stockResponse = await fetch(`${this.stockAppUrl}/api/deliveries`);
      console.log(`✅ App de stock: ${stockResponse.ok ? 'Accessible' : 'Inaccessible'}`);
    } catch (error) {
      console.log(`❌ App de stock: Inaccessible (${error.message})`);
    }
  }
}

// Exécution du script
async function main() {
  const syncService = new OrderSyncService();
  
  console.log('🚀 Script de synchronisation des commandes WhatsApp');
  console.log('=' .repeat(50));
  
  // Vérifier la connectivité
  await syncService.checkConnectivity();
  console.log('');
  
  // Synchroniser les commandes
  const result = await syncService.syncAllOrders();
  
  if (result.success) {
    console.log('\n🎉 Synchronisation terminée avec succès !');
  } else {
    console.log('\n💥 Échec de la synchronisation:', result.error);
  }
}

// Exécuter si appelé directement
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { OrderSyncService };
