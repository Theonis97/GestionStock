// Test des nouveaux endpoints WhatsApp publics
const http = require('http')

const BASE_URL = 'http://localhost:3000'
const WHATSAPP_API_KEY = 'whatsapp-bot-key-2024'

function makeRequest(path, method = 'GET', data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'X-WhatsApp-API-Key': WHATSAPP_API_KEY
      }
    }

    const req = http.request(options, (res) => {
      let body = ''
      res.on('data', (chunk) => {
        body += chunk
      })
      res.on('end', () => {
        try {
          const jsonBody = JSON.parse(body)
          resolve({ status: res.statusCode, data: jsonBody })
        } catch (e) {
          resolve({ status: res.statusCode, data: body })
        }
      })
    })

    req.on('error', (err) => {
      reject(err)
    })

    if (data) {
      req.write(JSON.stringify(data))
    }
    req.end()
  })
}

async function testWhatsAppEndpoints() {
  console.log('🧪 Test des endpoints WhatsApp publics...\n')

  try {
    // 1. Test parsing de message
    console.log('1️⃣ Test parsing de message:')
    const parseResponse = await makeRequest('/api/whatsapp/parse-message', 'POST', {
      message: 'Coca 2 10000f\nPizza 1 15000\nPain 3'
    })
    console.log('   Status:', parseResponse.status)
    console.log('   Résultat:', parseResponse.data)
    console.log('')

    // 2. Test recherche de produits
    console.log('2️⃣ Test recherche de produits:')
    const productResponse = await makeRequest('/api/whatsapp/products/search?query=coca&limit=5')
    console.log('   Status:', productResponse.status)
    console.log('   Résultat:', productResponse.data)
    console.log('')

    // 3. Test création de client
    console.log('3️⃣ Test création de client:')
    const clientResponse = await makeRequest('/api/whatsapp/clients/search', 'POST', {
      phone: '237123456789',
      firstName: 'Test',
      lastName: 'Client'
    })
    console.log('   Status:', clientResponse.status)
    console.log('   Résultat:', clientResponse.data)
    console.log('')

    // 4. Test recherche de boutique
    console.log('4️⃣ Test recherche de boutique:')
    const boutiqueResponse = await makeRequest('/api/whatsapp/boutiques/search?phone=237987654321')
    console.log('   Status:', boutiqueResponse.status)
    console.log('   Résultat:', boutiqueResponse.data)
    console.log('')

    // 5. Test création de commande (si client et boutique existent)
    if (clientResponse.status === 201 && boutiqueResponse.status === 200) {
      console.log('5️⃣ Test création de commande:')
      const orderResponse = await makeRequest('/api/whatsapp/orders', 'POST', {
        clientPhone: '237123456789',
        boutiquePhone: '237987654321',
        products: [
          { name: 'Coca', quantity: 2, price: '10000f' },
          { name: 'Pizza', quantity: 1, price: 15000 }
        ],
        notes: 'Commande test WhatsApp',
        deliveryAddress: '123 Test Street'
      })
      console.log('   Status:', orderResponse.status)
      console.log('   Résultat:', orderResponse.data)
      console.log('')
    } else {
      console.log('5️⃣ Test création de commande: SKIPPÉ (client ou boutique manquant)')
      console.log('')
    }

    // 6. Test exemples de parsing
    console.log('6️⃣ Test exemples de parsing:')
    const examplesResponse = await makeRequest('/api/whatsapp/parse-message')
    console.log('   Status:', examplesResponse.status)
    console.log('   Résultat:', examplesResponse.data)
    console.log('')

    console.log('✅ Tests terminés!')
    console.log('📝 Note: Les erreurs 404 sont normales si les données de test n\'existent pas')
    console.log('🔐 Tous les endpoints nécessitent la clé API WhatsApp')

  } catch (error) {
    console.error('❌ Erreur lors des tests:', error.message)
  }
}

// Exécuter les tests
testWhatsAppEndpoints()
