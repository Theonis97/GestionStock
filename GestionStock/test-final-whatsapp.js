/**
 * TEST FINAL - Intégration WhatsApp Bot
 * Simule l'envoi de commandes depuis un groupe WhatsApp vers l'application
 */

const WHATSAPP_API_KEY = 'whatsapp-bot-key-2024';
const BASE_URL = 'http://localhost:3000';

// Couleurs pour les logs
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
};

function log(color, ...args) {
  console.log(color, ...args, colors.reset);
}

/**
 * Simuler une commande reçue depuis un groupe WhatsApp
 */
async function simulateWhatsAppGroupOrder(orderData) {
  try {
    log(colors.cyan, '\n📱 Envoi commande depuis groupe WhatsApp...');
    console.log(JSON.stringify(orderData, null, 2));

    const response = await fetch(`${BASE_URL}/api/whatsapp/post_whatsapp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-WhatsApp-API-Key': WHATSAPP_API_KEY
      },
      body: JSON.stringify(orderData)
    });

    const result = await response.json();

    if (response.ok && result.success) {
      log(colors.green, '\n✅ SUCCÈS - Commande remontée dans l\'application !');
      console.log('\n📋 Détails:');
      console.log(`   Numéro de commande: ${result.data.order_number}`);
      console.log(`   Statut: ${result.data.status}`);
      console.log(`   Client: ${result.data.client.name}`);
      console.log(`   Téléphone: ${result.data.client.phone}`);
      console.log(`   Adresse: ${result.data.client.address}`);
      console.log(`   Boutique: ${result.data.boutique.name}`);
      console.log(`   Montant total: ${result.data.total_amount} FCFA`);
      console.log(`   Articles:`);
      result.data.items.forEach((item, i) => {
        console.log(`     ${i + 1}. ${item.product_name} x ${item.quantity} = ${item.total_price} FCFA`);
      });
      console.log(`   Date: ${new Date(result.data.created_at).toLocaleString('fr-FR')}`);
      
      return result;
    } else {
      log(colors.red, '\n❌ ÉCHEC');
      console.error(`   Erreur: ${result.error || 'Inconnue'}`);
      console.error(`   Message: ${result.message}`);
      if (result.not_found_products) {
        console.error(`   Produits non trouvés: ${result.not_found_products.join(', ')}`);
      }
      return null;
    }
  } catch (error) {
    log(colors.red, '\n❌ ERREUR RÉSEAU');
    console.error(error);
    return null;
  }
}

/**
 * Test avec plusieurs commandes réalistes
 */
async function runTests() {
  log(colors.magenta, '\n╔════════════════════════════════════════════════════════════╗');
  log(colors.magenta, '║     TEST REMONTÉE COMMANDES WHATSAPP → APPLICATION        ║');
  log(colors.magenta, '╚════════════════════════════════════════════════════════════╝');

  console.log('\n📌 Configuration:');
  console.log(`   URL API: ${BASE_URL}/api/whatsapp/post_whatsapp`);
  console.log(`   Clé API: ${WHATSAPP_API_KEY}`);
  console.log(`   Date: ${new Date().toLocaleString('fr-FR')}\n`);

  const testOrders = [
    {
      name: 'Commande Simple',
      data: {
        contact_person_name: 'Marie Nguele',
        phone: '+237690111111',
        address: 'Akwa, Douala',
        boutique_phone: '+237691234567',
        products: [
          { name: 'Coca Cola', quantity: 10, price: 500 }
        ],
        notes: 'Commande du groupe WhatsApp - Akwa',
        whatsapp_message_id: `wamid_test_${Date.now()}_1`
      }
    },
    {
      name: 'Commande Multiple Produits',
      data: {
        contact_person_name: 'Paul Kamga',
        phone: '+237690222222',
        address: 'Bonamoussadi, Douala',
        boutique_phone: '+237691234567',
        products: [
          { name: 'Coca Cola', quantity: 15, price: 500 },
          { name: 'Fanta', quantity: 10, price: 500 },
          { name: 'Sprite', quantity: 5, price: 500 }
        ],
        notes: 'Commande du groupe WhatsApp - Bonamoussadi',
        whatsapp_message_id: `wamid_test_${Date.now()}_2`
      }
    },
    {
      name: 'Commande Urgente',
      data: {
        contact_person_name: 'Sophie Mbida',
        phone: '+237690333333',
        address: 'Bonabéri, Douala',
        boutique_phone: '+237691234567',
        products: [
          { name: 'Eau minérale', quantity: 50, price: 300 },
          { name: 'Coca Cola', quantity: 20, price: 500 }
        ],
        notes: '🚨 URGENT - Événement ce soir - Livrer avant 18h',
        whatsapp_message_id: `wamid_test_${Date.now()}_3`
      }
    },
    {
      name: 'Nouvelle Cliente',
      data: {
        contact_person_name: 'Alice Ngo Basse',
        phone: '+237690444444',
        address: 'Bépanda, Douala',
        boutique_phone: '+237691234567',
        products: [
          { name: 'Fanta', quantity: 8, price: 500 }
        ],
        notes: 'Première commande depuis le groupe WhatsApp',
        whatsapp_message_id: `wamid_test_${Date.now()}_4`
      }
    }
  ];

  const results = {
    success: 0,
    failed: 0,
    total: testOrders.length
  };

  for (let i = 0; i < testOrders.length; i++) {
    const test = testOrders[i];
    
    log(colors.blue, `\n${'═'.repeat(60)}`);
    log(colors.yellow, `📝 TEST ${i + 1}/${testOrders.length}: ${test.name}`);
    log(colors.blue, '═'.repeat(60));

    const result = await simulateWhatsAppGroupOrder(test.data);
    
    if (result && result.success) {
      results.success++;
    } else {
      results.failed++;
    }

    // Pause entre chaque test
    if (i < testOrders.length - 1) {
      log(colors.blue, '\n⏳ Attente 2 secondes...');
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  // Résumé final
  log(colors.magenta, '\n╔════════════════════════════════════════════════════════════╗');
  log(colors.magenta, '║                    RÉSUMÉ DES TESTS                        ║');
  log(colors.magenta, '╚════════════════════════════════════════════════════════════╝');
  
  console.log(`\n   Total de commandes: ${results.total}`);
  log(colors.green, `   ✅ Succès: ${results.success}`);
  log(colors.red, `   ❌ Échecs: ${results.failed}`);
  
  const successRate = ((results.success / results.total) * 100).toFixed(1);
  
  if (results.success === results.total) {
    log(colors.green, `\n   🎉 PARFAIT ! Toutes les commandes ont été remontées (${successRate}%)`);
  } else if (results.success > 0) {
    log(colors.yellow, `\n   ⚠️ PARTIEL - ${successRate}% de succès`);
  } else {
    log(colors.red, `\n   ❌ ÉCHEC COMPLET - Aucune commande remontée`);
  }

  log(colors.blue, '\n📊 Vérifiez maintenant votre application web pour voir les commandes !');
  log(colors.blue, '   URL: http://localhost:3000/deliveries\n');
}

// Exécuter les tests
runTests().catch(error => {
  log(colors.red, '\n❌ ERREUR FATALE');
  console.error(error);
  process.exit(1);
});

