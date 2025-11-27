const fetch = require('node-fetch');

const API_BASE = 'http://localhost:3000';

async function testWhatsAppIntegration() {
  console.log('🧪 Test d\'intégration des commandes WhatsApp dans /deliveries');
  console.log('='.repeat(60));

  try {
    // 1. Test de connexion à l'API des commandes WhatsApp
    console.log('\n1. Test de l\'API des commandes WhatsApp...');
    const whatsappOrdersRes = await fetch(`${API_BASE}/api/orders?source=WHATSAPP`);
    
    if (whatsappOrdersRes.ok) {
      const whatsappData = await whatsappOrdersRes.json();
      console.log('✅ API WhatsApp accessible');
      console.log(`   📱 Commandes WhatsApp trouvées: ${whatsappData.orders?.length || 0}`);
      
      if (whatsappData.orders?.length > 0) {
        const order = whatsappData.orders[0];
        console.log(`   📋 Exemple de commande: ${order.orderNumber || order._id}`);
        console.log(`   👤 Client: ${order.client?.firstName || 'N/A'} ${order.client?.lastName || 'N/A'}`);
        console.log(`   🏪 Boutique: ${order.boutique?.name || 'N/A'}`);
        console.log(`   💰 Montant: ${order.totalAmount || 0} FCFA`);
        console.log(`   📊 Statut: ${order.status || 'N/A'}`);
      }
    } else {
      console.log('❌ Erreur API WhatsApp:', whatsappOrdersRes.status);
    }

    // 2. Test de l'API des commandes normales
    console.log('\n2. Test de l\'API des commandes normales...');
    const normalOrdersRes = await fetch(`${API_BASE}/api/orders`);
    
    if (normalOrdersRes.ok) {
      const normalData = await normalOrdersRes.json();
      console.log('✅ API commandes normales accessible');
      console.log(`   📦 Commandes normales trouvées: ${normalData.orders?.length || 0}`);
    } else {
      console.log('❌ Erreur API commandes normales:', normalOrdersRes.status);
    }

    // 3. Test de création d'une commande WhatsApp de test
    console.log('\n3. Test de création d\'une commande WhatsApp...');
    const testOrder = {
      clientPhone: '+237123456789',
      boutiquePhone: '+237987654321',
      products: [
        {
          name: 'Test Product',
          quantity: 2,
          price: 5000
        }
      ],
      totalAmount: 10000,
      deliveryAddress: 'Adresse de test',
      whatsappMessageId: 'test_msg_' + Date.now()
    };

    const createRes = await fetch(`${API_BASE}/api/whatsapp/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-WhatsApp-API-Key': 'whatsapp-secret-key-2024'
      },
      body: JSON.stringify(testOrder)
    });

    if (createRes.ok) {
      const createData = await createRes.json();
      console.log('✅ Commande WhatsApp créée avec succès');
      console.log(`   📋 Numéro: ${createData.order?.orderNumber || createData.order?._id}`);
      console.log(`   💰 Montant: ${createData.order?.totalAmount} FCFA`);
    } else {
      const errorData = await createRes.json();
      console.log('❌ Erreur création commande WhatsApp:', errorData.error || createRes.status);
    }

    // 4. Vérification finale
    console.log('\n4. Vérification finale...');
    const finalCheckRes = await fetch(`${API_BASE}/api/orders?source=WHATSAPP`);
    
    if (finalCheckRes.ok) {
      const finalData = await finalCheckRes.json();
      console.log(`✅ Total commandes WhatsApp après test: ${finalData.orders?.length || 0}`);
    }

    console.log('\n🎉 Test d\'intégration terminé !');
    console.log('\n📝 Instructions pour tester dans le navigateur:');
    console.log('   1. Allez sur http://localhost:3000/deliveries');
    console.log('   2. Connectez-vous avec un compte admin');
    console.log('   3. Vous devriez voir les filtres:');
    console.log('      - "Toutes les commandes"');
    console.log('      - "📱 Commandes WhatsApp"');
    console.log('      - "Commandes normales"');
    console.log('   4. Les commandes WhatsApp auront l\'icône 📱');
    console.log('   5. Les nouvelles commandes WhatsApp apparaîtront automatiquement');

  } catch (error) {
    console.error('❌ Erreur lors du test:', error.message);
  }
}

// Exécuter le test
testWhatsAppIntegration();
