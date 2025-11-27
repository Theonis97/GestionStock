// Script de vérification de connectivité WhatsApp pour votre application de stock
const fetch = require('node-fetch');

class WhatsAppConnectivityChecker {
  constructor() {
    this.stockAppUrl = 'http://localhost:3000'; // Votre app de stock
    this.whatsappApiKey = 'whatsapp-bot-key-2024'; // Clé API WhatsApp
  }

  // Vérifier la connectivité de votre application
  async checkStockAppConnectivity() {
    console.log('🔍 Vérification de la connectivité de votre app de stock...');
    
    try {
      const response = await fetch(`${this.stockAppUrl}/api/orders`);
      if (response.ok) {
        const data = await response.json();
        console.log(`✅ App de stock: Accessible (${data.data?.length || 0} commandes trouvées)`);
        return true;
      } else {
        console.log(`❌ App de stock: Erreur HTTP ${response.status}`);
        return false;
      }
    } catch (error) {
      console.log(`❌ App de stock: Inaccessible (${error.message})`);
      return false;
    }
  }

  // Vérifier les endpoints WhatsApp
  async checkWhatsAppEndpoints() {
    console.log('\n📱 Vérification des endpoints WhatsApp...');
    
    const endpoints = [
      { name: 'Commandes WhatsApp', url: '/api/orders?source=WHATSAPP' },
      { name: 'API WhatsApp Orders', url: '/api/whatsapp/orders' },
      { name: 'API WhatsApp Clients', url: '/api/whatsapp/clients/search' },
      { name: 'API WhatsApp Products', url: '/api/whatsapp/products/search' },
      { name: 'API WhatsApp Boutiques', url: '/api/whatsapp/boutiques/search' },
      { name: 'API WhatsApp Parse', url: '/api/whatsapp/parse-message' }
    ];

    for (const endpoint of endpoints) {
      try {
        const response = await fetch(`${this.stockAppUrl}${endpoint.url}`, {
          headers: {
            'X-WhatsApp-API-Key': this.whatsappApiKey
          }
        });
        
        if (response.ok) {
          console.log(`✅ ${endpoint.name}: Accessible`);
        } else {
          console.log(`⚠️  ${endpoint.name}: Erreur HTTP ${response.status}`);
        }
      } catch (error) {
        console.log(`❌ ${endpoint.name}: Inaccessible (${error.message})`);
      }
    }
  }

  // Tester la création d'une commande WhatsApp
  async testWhatsAppOrderCreation() {
    console.log('\n🧪 Test de création d\'une commande WhatsApp...');
    
    const testOrder = {
      clientPhone: '+237123456789',
      boutiquePhone: '+237987654321',
      products: [
        {
          name: 'Test Product',
          quantity: 1,
          price: 5000
        }
      ],
      totalAmount: 5000,
      deliveryAddress: 'Adresse de test',
      whatsappMessageId: 'test_' + Date.now()
    };

    try {
      const response = await fetch(`${this.stockAppUrl}/api/whatsapp/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-WhatsApp-API-Key': this.whatsappApiKey
        },
        body: JSON.stringify(testOrder)
      });

      if (response.ok) {
        const data = await response.json();
        console.log(`✅ Test création commande: Succès`);
        console.log(`   📋 Commande créée: ${data.order?._id || 'N/A'}`);
        return true;
      } else {
        const errorData = await response.json();
        console.log(`❌ Test création commande: Échec - ${errorData.error || response.status}`);
        return false;
      }
    } catch (error) {
      console.log(`❌ Test création commande: Erreur - ${error.message}`);
      return false;
    }
  }

  // Vérifier les commandes WhatsApp existantes
  async checkExistingWhatsAppOrders() {
    console.log('\n📊 Vérification des commandes WhatsApp existantes...');
    
    try {
      const response = await fetch(`${this.stockAppUrl}/api/orders?source=WHATSAPP`);
      if (response.ok) {
        const data = await response.json();
        const orders = data.data || [];
        
        console.log(`📦 ${orders.length} commandes WhatsApp trouvées`);
        
        if (orders.length > 0) {
          console.log('\n📋 Détails des commandes:');
          orders.slice(0, 3).forEach((order, index) => {
            console.log(`   ${index + 1}. ${order.clientPhone} - ${order.totalAmount} FCFA - ${order.status}`);
          });
          
          if (orders.length > 3) {
            console.log(`   ... et ${orders.length - 3} autres commandes`);
          }
        }
        
        return orders.length;
      } else {
        console.log(`❌ Erreur lors de la récupération: HTTP ${response.status}`);
        return 0;
      }
    } catch (error) {
      console.log(`❌ Erreur lors de la récupération: ${error.message}`);
      return 0;
    }
  }

  // Diagnostic complet
  async runFullDiagnostic() {
    console.log('🚀 Diagnostic de connectivité WhatsApp');
    console.log('='.repeat(50));
    
    // 1. Vérifier l'app de stock
    const stockAppOk = await this.checkStockAppConnectivity();
    
    if (!stockAppOk) {
      console.log('\n💥 Votre application de stock n\'est pas accessible !');
      console.log('   Vérifiez que le serveur tourne sur http://localhost:3000');
      return;
    }
    
    // 2. Vérifier les endpoints WhatsApp
    await this.checkWhatsAppEndpoints();
    
    // 3. Vérifier les commandes existantes
    const orderCount = await this.checkExistingWhatsAppOrders();
    
    // 4. Tester la création
    await this.testWhatsAppOrderCreation();
    
    // Résumé
    console.log('\n📊 Résumé du diagnostic:');
    console.log(`✅ Application de stock: ${stockAppOk ? 'Opérationnelle' : 'Problème'}`);
    console.log(`📱 Commandes WhatsApp: ${orderCount} trouvées`);
    console.log(`🔗 Intégration: ${orderCount > 0 ? 'Active' : 'Aucune commande'}`);
    
    if (orderCount > 0) {
      console.log('\n🎉 Votre bot WhatsApp est connecté et fonctionnel !');
      console.log('   Les commandes WhatsApp sont intégrées dans votre app de stock.');
    } else {
      console.log('\n⚠️  Aucune commande WhatsApp trouvée.');
      console.log('   Le bot peut être connecté mais n\'a pas encore reçu de commandes.');
    }
  }
}

// Exécution du diagnostic
async function main() {
  const checker = new WhatsAppConnectivityChecker();
  await checker.runFullDiagnostic();
}

// Exécuter si appelé directement
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { WhatsAppConnectivityChecker };
