/**
 * Script de test pour l'intégration WhatsApp - Création de commandes
 * Ce script simule un bot WhatsApp qui envoie des commandes à votre système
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
};

function log(color, ...args) {
  console.log(color, ...args, colors.reset);
}

/**
 * Test 1: Créer une commande WhatsApp complète
 */
async function testCreateWhatsAppOrder() {
  log(colors.cyan, '\n🧪 TEST 1: Création d\'une commande WhatsApp');
  log(colors.blue, '━'.repeat(60));

  const orderData = {
    clientPhone: '+237690123456',           // Numéro du client
    boutiquePhone: '+237691234567',         // Numéro de la boutique
    products: [
      {
        name: 'Coca Cola',                  // Nom du produit (recherche fuzzy)
        quantity: 10,                       // Quantité commandée
        price: 500                          // Prix unitaire (optionnel)
      },
      {
        name: 'Fanta',
        quantity: 5,
        price: 500
      },
      {
        name: 'Eau minérale',
        quantity: 20,
        price: 300
      }
    ],
    notes: '🤖 Commande créée automatiquement via bot WhatsApp',
    deliveryAddress: '123 Rue de la Liberté, Douala, Cameroun',
    whatsappMessageId: `wamid_${Date.now()}_test`
  };

  try {
    log(colors.yellow, '\n📤 Envoi de la commande...');
    console.log(JSON.stringify(orderData, null, 2));

    const response = await fetch(`${BASE_URL}/api/whatsapp/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-WhatsApp-API-Key': WHATSAPP_API_KEY
      },
      body: JSON.stringify(orderData)
    });

    const result = await response.json();

    if (response.ok) {
      log(colors.green, '\n✅ SUCCÈS - Commande créée !');
      console.log('\n📋 Détails de la commande:');
      console.log(`   ID: ${result._id}`);
      console.log(`   Numéro: ${result.orderNumber}`);
      console.log(`   Statut: ${result.status}`);
      console.log(`   Montant total: ${result.totalAmount} FCFA`);
      console.log(`   Client: ${result.client.firstName} ${result.client.lastName}`);
      console.log(`   Téléphone: ${result.client.phone}`);
      console.log(`   Boutique: ${result.boutique.name}`);
      console.log(`   Articles: ${result.items.length}`);
      console.log(`   Date: ${new Date(result.createdAt).toLocaleString('fr-FR')}`);
      
      return result;
    } else {
      log(colors.red, '\n❌ ERREUR');
      console.error(`   Statut: ${response.status}`);
      console.error(`   Message: ${result.error || result.message}`);
      return null;
    }
  } catch (error) {
    log(colors.red, '\n❌ ERREUR RÉSEAU');
    console.error(error);
    return null;
  }
}

/**
 * Test 2: Créer plusieurs commandes en masse
 */
async function testBulkWhatsAppOrders() {
  log(colors.cyan, '\n🧪 TEST 2: Création de plusieurs commandes WhatsApp');
  log(colors.blue, '━'.repeat(60));

  const orders = [
    {
      clientPhone: '+237690111111',
      boutiquePhone: '+237691234567',
      products: [
        { name: 'Sprite', quantity: 15, price: 500 },
        { name: 'Coca Cola', quantity: 10, price: 500 }
      ],
      notes: 'Commande urgente - Livraison avant 18h',
      deliveryAddress: 'Akwa, Douala'
    },
    {
      clientPhone: '+237690222222',
      boutiquePhone: '+237691234567',
      products: [
        { name: 'Fanta', quantity: 20, price: 500 }
      ],
      notes: 'Client régulier',
      deliveryAddress: 'Bonamoussadi, Douala'
    },
    {
      clientPhone: '+237690333333',
      boutiquePhone: '+237691234567',
      products: [
        { name: 'Eau minérale', quantity: 50, price: 300 },
        { name: 'Coca Cola', quantity: 30, price: 500 }
      ],
      notes: 'Commande pour événement',
      deliveryAddress: 'Bonabéri, Douala'
    }
  ];

  const results = [];

  for (let i = 0; i < orders.length; i++) {
    log(colors.yellow, `\n📤 Commande ${i + 1}/${orders.length}...`);
    
    try {
      const response = await fetch(`${BASE_URL}/api/whatsapp/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-WhatsApp-API-Key': WHATSAPP_API_KEY
        },
        body: JSON.stringify({
          ...orders[i],
          whatsappMessageId: `wamid_bulk_${Date.now()}_${i}`
        })
      });

      const result = await response.json();

      if (response.ok) {
        log(colors.green, `   ✅ ${result.orderNumber} - ${result.totalAmount} FCFA`);
        results.push(result);
      } else {
        log(colors.red, `   ❌ Erreur: ${result.error}`);
      }

      // Pause de 500ms entre chaque commande
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (error) {
      log(colors.red, `   ❌ Erreur réseau`);
    }
  }

  log(colors.green, `\n✅ ${results.length}/${orders.length} commandes créées avec succès`);
  return results;
}

/**
 * Test 3: Vérifier les commandes WhatsApp créées
 */
async function testGetWhatsAppOrders() {
  log(colors.cyan, '\n🧪 TEST 3: Récupération des commandes WhatsApp');
  log(colors.blue, '━'.repeat(60));

  try {
    const response = await fetch(`${BASE_URL}/api/orders?source=WHATSAPP&limit=10`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    const result = await response.json();

    if (response.ok) {
      log(colors.green, `\n✅ ${result.orders.length} commandes WhatsApp trouvées`);
      
      console.log('\n📋 Liste des commandes:');
      result.orders.forEach((order, index) => {
        console.log(`\n${index + 1}. ${order.orderNumber}`);
        console.log(`   Client: ${order.client?.firstName} ${order.client?.lastName}`);
        console.log(`   Téléphone: ${order.client?.phone}`);
        console.log(`   Boutique: ${order.boutique?.name || 'N/A'}`);
        console.log(`   Montant: ${order.totalAmount} FCFA`);
        console.log(`   Statut: ${order.status}`);
        console.log(`   Articles: ${order.items?.length || 0}`);
        console.log(`   Date: ${new Date(order.createdAt).toLocaleString('fr-FR')}`);
      });

      return result;
    } else {
      log(colors.red, '\n❌ ERREUR');
      console.error(result);
      return null;
    }
  } catch (error) {
    log(colors.red, '\n❌ ERREUR RÉSEAU');
    console.error(error);
    return null;
  }
}

/**
 * Test 4: Simuler un message WhatsApp complet
 */
async function testWhatsAppMessageSimulation() {
  log(colors.cyan, '\n🧪 TEST 4: Simulation message WhatsApp complet');
  log(colors.blue, '━'.repeat(60));

  // Simuler un message WhatsApp typique reçu par le bot
  const whatsappMessage = `
🛒 NOUVELLE COMMANDE

Client: Jean Dupont
Téléphone: +237690555555
Boutique: +237691234567

Produits:
- Coca Cola x 10 @ 500 FCFA
- Fanta Orange x 5 @ 500 FCFA  
- Eau Minérale x 20 @ 300 FCFA

Adresse: Bépanda, Douala
Notes: Appeler avant livraison
  `.trim();

  console.log('\n📱 Message WhatsApp reçu:');
  console.log(colors.yellow, whatsappMessage, colors.reset);

  // Parser et créer la commande
  const orderData = {
    clientPhone: '+237690555555',
    boutiquePhone: '+237691234567',
    products: [
      { name: 'Coca Cola', quantity: 10, price: 500 },
      { name: 'Fanta Orange', quantity: 5, price: 500 },
      { name: 'Eau Minérale', quantity: 20, price: 300 }
    ],
    notes: 'Appeler avant livraison',
    deliveryAddress: 'Bépanda, Douala',
    whatsappMessageId: `wamid_simulation_${Date.now()}`
  };

  try {
    const response = await fetch(`${BASE_URL}/api/whatsapp/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-WhatsApp-API-Key': WHATSAPP_API_KEY
      },
      body: JSON.stringify(orderData)
    });

    const result = await response.json();

    if (response.ok) {
      log(colors.green, '\n✅ Message WhatsApp traité avec succès !');
      console.log(`   Commande créée: ${result.orderNumber}`);
      console.log(`   Montant total: ${result.totalAmount} FCFA`);
      return result;
    } else {
      log(colors.red, '\n❌ Erreur de traitement');
      console.error(result);
      return null;
    }
  } catch (error) {
    log(colors.red, '\n❌ ERREUR');
    console.error(error);
    return null;
  }
}

/**
 * Test 5: Tester la gestion des erreurs
 */
async function testErrorHandling() {
  log(colors.cyan, '\n🧪 TEST 5: Gestion des erreurs');
  log(colors.blue, '━'.repeat(60));

  const testCases = [
    {
      name: 'Client manquant',
      data: {
        boutiquePhone: '+237691234567',
        products: [{ name: 'Coca Cola', quantity: 10, price: 500 }]
      }
    },
    {
      name: 'Boutique inexistante',
      data: {
        clientPhone: '+237690123456',
        boutiquePhone: '+237699999999',
        products: [{ name: 'Coca Cola', quantity: 10, price: 500 }]
      }
    },
    {
      name: 'Produit inexistant',
      data: {
        clientPhone: '+237690123456',
        boutiquePhone: '+237691234567',
        products: [{ name: 'Produit Imaginaire XYZ', quantity: 10, price: 500 }]
      }
    },
    {
      name: 'Authentification invalide',
      data: {
        clientPhone: '+237690123456',
        boutiquePhone: '+237691234567',
        products: [{ name: 'Coca Cola', quantity: 10, price: 500 }]
      },
      invalidAuth: true
    }
  ];

  for (const testCase of testCases) {
    log(colors.yellow, `\n📝 Test: ${testCase.name}`);

    try {
      const response = await fetch(`${BASE_URL}/api/whatsapp/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-WhatsApp-API-Key': testCase.invalidAuth ? 'invalid-key' : WHATSAPP_API_KEY
        },
        body: JSON.stringify(testCase.data)
      });

      const result = await response.json();

      if (!response.ok) {
        log(colors.green, `   ✅ Erreur détectée correctement: ${result.error}`);
      } else {
        log(colors.red, `   ❌ L'erreur n'a pas été détectée`);
      }
    } catch (error) {
      log(colors.green, `   ✅ Erreur réseau (attendue)`);
    }
  }
}

/**
 * Fonction principale - Exécuter tous les tests
 */
async function runAllTests() {
  log(colors.green, '\n╔════════════════════════════════════════════════════════════╗');
  log(colors.green, '║   TEST D\'INTÉGRATION WHATSAPP - SYSTÈME DE COMMANDES     ║');
  log(colors.green, '╚════════════════════════════════════════════════════════════╝');

  console.log('\n📌 Configuration:');
  console.log(`   URL: ${BASE_URL}`);
  console.log(`   API Key: ${WHATSAPP_API_KEY}`);
  console.log(`   Date: ${new Date().toLocaleString('fr-FR')}`);

  try {
    // Test 1: Commande simple
    await testCreateWhatsAppOrder();
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Test 2: Commandes en masse
    await testBulkWhatsAppOrders();
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Test 3: Récupération des commandes
    await testGetWhatsAppOrders();
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Test 4: Simulation message WhatsApp
    await testWhatsAppMessageSimulation();
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Test 5: Gestion des erreurs
    await testErrorHandling();

    log(colors.green, '\n╔════════════════════════════════════════════════════════════╗');
    log(colors.green, '║              ✅ TOUS LES TESTS TERMINÉS                    ║');
    log(colors.green, '╚════════════════════════════════════════════════════════════╝\n');

  } catch (error) {
    log(colors.red, '\n❌ ERREUR FATALE');
    console.error(error);
    process.exit(1);
  }
}

// Exécuter les tests
runAllTests();

