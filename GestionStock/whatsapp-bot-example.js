/**
 * EXEMPLE DE BOT WHATSAPP
 * 
 * Ce bot écoute un groupe WhatsApp et remonte automatiquement
 * les commandes vers votre application de gestion de stock
 * 
 * Installation:
 * npm install whatsapp-web.js qrcode-terminal
 */

const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

// ========== CONFIGURATION ==========
const CONFIG = {
  API_URL: 'http://localhost:3000/api/whatsapp/post_whatsapp',
  API_KEY: 'whatsapp-bot-key-2024',
  
  // ID du groupe WhatsApp à surveiller (vous le trouverez dans les logs)
  GROUP_ID: null, // Exemple: '123456789-1234567890@g.us'
  
  // Numéro WhatsApp de votre boutique
  BOUTIQUE_PHONE: '+237691234567',
  
  // Mot-clé pour déclencher une commande
  COMMAND_KEYWORD: 'COMMANDE',
  
  // Debug mode
  DEBUG: true
};

// ========== INITIALISATION DU CLIENT WHATSAPP ==========
const client = new Client({
  authStrategy: new LocalAuth({
    clientId: 'intech-stock-bot'
  }),
  puppeteer: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  }
});

// ========== FONCTIONS UTILITAIRES ==========

function log(emoji, ...messages) {
  const timestamp = new Date().toLocaleTimeString('fr-FR');
  console.log(`[${timestamp}] ${emoji}`, ...messages);
}

/**
 * Parser un message WhatsApp pour extraire les informations de commande
 * 
 * Format attendu:
 * COMMANDE
 * Client: Jean Dupont
 * Tel: +237690123456
 * Adresse: Akwa, Douala
 * 
 * Produits:
 * - Coca Cola x 10
 * - Fanta x 5
 * - Sprite x 3
 * 
 * Notes: Livraison urgente
 */
function parseOrderMessage(messageText) {
  try {
    const lines = messageText.split('\n').map(line => line.trim());
    
    const orderData = {
      contact_person_name: '',
      phone: '',
      address: '',
      products: [],
      notes: ''
    };
    
    let inProductsSection = false;
    
    for (const line of lines) {
      // Client
      if (line.toLowerCase().startsWith('client:')) {
        orderData.contact_person_name = line.substring(7).trim();
      }
      // Téléphone
      else if (line.toLowerCase().match(/^(tel|phone|téléphone|telephone):/)) {
        orderData.phone = line.split(':')[1].trim();
      }
      // Adresse
      else if (line.toLowerCase().startsWith('adresse:')) {
        orderData.address = line.substring(8).trim();
      }
      // Section produits
      else if (line.toLowerCase().includes('produit')) {
        inProductsSection = true;
      }
      // Notes
      else if (line.toLowerCase().startsWith('note')) {
        orderData.notes = line.split(':')[1]?.trim() || '';
        inProductsSection = false;
      }
      // Produit (ligne commençant par - ou •)
      else if (inProductsSection && (line.startsWith('-') || line.startsWith('•'))) {
        // Format: - Coca Cola x 10 @ 500
        // ou: - Coca Cola x 10
        const productLine = line.substring(1).trim();
        
        // Regex pour extraire: nom x quantité @ prix (optionnel)
        const match = productLine.match(/^(.+?)\s+x\s+(\d+)(?:\s+@\s+(\d+))?/i);
        
        if (match) {
          const product = {
            name: match[1].trim(),
            quantity: parseInt(match[2]),
          };
          
          if (match[3]) {
            product.price = parseInt(match[3]);
          }
          
          orderData.products.push(product);
        }
      }
    }
    
    return orderData;
  } catch (error) {
    log('❌', 'Erreur lors du parsing du message:', error.message);
    return null;
  }
}

/**
 * Envoyer la commande à l'API
 */
async function sendOrderToAPI(orderData) {
  try {
    log('📤', 'Envoi de la commande à l\'API...');
    
    if (CONFIG.DEBUG) {
      console.log('Données envoyées:', JSON.stringify(orderData, null, 2));
    }
    
    const response = await fetch(CONFIG.API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-WhatsApp-API-Key': CONFIG.API_KEY
      },
      body: JSON.stringify({
        ...orderData,
        boutique_phone: CONFIG.BOUTIQUE_PHONE,
        whatsapp_message_id: `wa_${Date.now()}`
      })
    });
    
    const result = await response.json();
    
    if (response.ok && result.success) {
      log('✅', 'Commande créée avec succès:', result.data.order_number);
      return result;
    } else {
      log('❌', 'Erreur API:', result.message);
      return null;
    }
  } catch (error) {
    log('❌', 'Erreur lors de l\'envoi:', error.message);
    return null;
  }
}

/**
 * Traiter un message de commande
 */
async function handleOrderMessage(message) {
  try {
    const chat = await message.getChat();
    const contact = await message.getContact();
    const messageText = message.body;
    
    log('📨', `Message reçu de ${contact.pushname || contact.number}`);
    
    // Vérifier que c'est bien le bon groupe (si configuré)
    if (CONFIG.GROUP_ID && chat.id._serialized !== CONFIG.GROUP_ID) {
      if (CONFIG.DEBUG) {
        log('⏭️', 'Message ignoré (pas le bon groupe)');
      }
      return;
    }
    
    // Vérifier que le message contient le mot-clé
    if (!messageText.toUpperCase().includes(CONFIG.COMMAND_KEYWORD)) {
      if (CONFIG.DEBUG) {
        log('⏭️', 'Message ignoré (pas de mot-clé COMMANDE)');
      }
      return;
    }
    
    log('🎯', 'Message de commande détecté !');
    
    // Parser le message
    const orderData = parseOrderMessage(messageText);
    
    if (!orderData || !orderData.contact_person_name || !orderData.phone) {
      log('⚠️', 'Impossible de parser le message');
      await message.reply(
        '❌ Format de commande invalide.\n\n' +
        'Format attendu:\n' +
        'COMMANDE\n' +
        'Client: Nom Prénom\n' +
        'Tel: +237690123456\n' +
        'Adresse: Votre adresse\n\n' +
        'Produits:\n' +
        '- Coca Cola x 10\n' +
        '- Fanta x 5\n\n' +
        'Notes: Vos notes (optionnel)'
      );
      return;
    }
    
    log('✅', 'Message parsé avec succès');
    log('👤', `Client: ${orderData.contact_person_name} (${orderData.phone})`);
    log('📦', `Produits: ${orderData.products.length}`);
    
    // Envoyer à l'API
    const result = await sendOrderToAPI(orderData);
    
    if (result && result.success) {
      // Répondre au client
      await message.reply(
        `✅ *Commande enregistrée !*\n\n` +
        `📋 Numéro: *${result.data.order_number}*\n` +
        `👤 Client: ${result.data.client.name}\n` +
        `📍 Adresse: ${result.data.client.address}\n` +
        `🏪 Boutique: ${result.data.boutique.name}\n` +
        `💰 Montant total: *${result.data.total_amount} FCFA*\n\n` +
        `📦 Articles:\n` +
        result.data.items.map((item, i) => 
          `${i + 1}. ${item.product_name} x ${item.quantity} = ${item.total_price} FCFA`
        ).join('\n') +
        `\n\n✨ Votre commande sera traitée dans les plus brefs délais.`
      );
      
      log('✅', 'Confirmation envoyée au client');
    } else {
      // Erreur
      await message.reply(
        `❌ *Erreur lors de l'enregistrement*\n\n` +
        `Une erreur s'est produite. Veuillez vérifier:\n` +
        `- Les noms des produits\n` +
        `- Les quantités disponibles\n` +
        `- Votre numéro de téléphone\n\n` +
        `Ou contactez l'administrateur.`
      );
      
      log('❌', 'Message d\'erreur envoyé au client');
    }
  } catch (error) {
    log('❌', 'Erreur lors du traitement:', error.message);
    try {
      await message.reply('❌ Une erreur s\'est produite. Veuillez réessayer.');
    } catch (e) {
      // Ignore les erreurs d'envoi
    }
  }
}

// ========== ÉVÉNEMENTS DU CLIENT ==========

client.on('qr', (qr) => {
  log('📱', 'Scannez ce QR code avec WhatsApp:');
  qrcode.generate(qr, { small: true });
});

client.on('authenticated', () => {
  log('✅', 'Authentification réussie !');
});

client.on('ready', async () => {
  log('🚀', 'Bot WhatsApp prêt et connecté !');
  log('📡', 'En attente de commandes...\n');
  
  // Lister les groupes disponibles
  const chats = await client.getChats();
  const groups = chats.filter(chat => chat.isGroup);
  
  log('📋', `${groups.length} groupe(s) trouvé(s):`);
  groups.forEach((group, i) => {
    console.log(`   ${i + 1}. ${group.name} (ID: ${group.id._serialized})`);
  });
  
  if (!CONFIG.GROUP_ID && groups.length > 0) {
    log('⚠️', 'Aucun GROUP_ID configuré. Le bot écoutera TOUS les groupes.');
    log('💡', 'Pour limiter à un groupe, copiez l\'ID ci-dessus dans CONFIG.GROUP_ID');
  }
  
  console.log('');
});

client.on('message', async (message) => {
  const chat = await message.getChat();
  
  // Ignorer les messages non-groupe
  if (!chat.isGroup) {
    return;
  }
  
  // Traiter les commandes
  await handleOrderMessage(message);
});

client.on('disconnected', (reason) => {
  log('🔌', 'Déconnecté:', reason);
  log('🔄', 'Redémarrage dans 5 secondes...');
  setTimeout(() => {
    client.initialize();
  }, 5000);
});

// ========== GESTION DES ERREURS ==========

client.on('auth_failure', (message) => {
  log('❌', 'Échec d\'authentification:', message);
  log('💡', 'Supprimez le dossier .wwebjs_auth et réessayez');
});

process.on('SIGINT', async () => {
  log('👋', 'Arrêt du bot...');
  await client.destroy();
  process.exit(0);
});

process.on('unhandledRejection', (error) => {
  log('❌', 'Erreur non gérée:', error);
});

// ========== DÉMARRAGE ==========

log('🤖', 'Démarrage du bot WhatsApp Intech-Stock...');
log('📋', 'Configuration:');
console.log('   API URL:', CONFIG.API_URL);
console.log('   Boutique:', CONFIG.BOUTIQUE_PHONE);
console.log('   Mot-clé:', CONFIG.COMMAND_KEYWORD);
console.log('');

client.initialize();

