// Script de test pour les nouvelles fonctionnalités WhatsApp
const http = require('http')

const BASE_URL = 'http://localhost:3000'

// Fonction pour faire des requêtes HTTP
function makeRequest(path, method = 'GET', data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_TOKEN_HERE' // Remplacez par un vrai token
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

async function testWhatsAppFeatures() {
  console.log('🧪 Test des fonctionnalités WhatsApp...\n')

  try {
    // 1. Test recherche de produits
    console.log('1️⃣ Test recherche de produits:')
    const productSearch = await makeRequest('/api/products/search?query=coca&limit=5')
    console.log('   Status:', productSearch.status)
    console.log('   Résultat:', productSearch.data)
    console.log('')

    // 2. Test recherche de client par téléphone
    console.log('2️⃣ Test recherche de client par téléphone:')
    const clientSearch = await makeRequest('/api/clients/search?phone=237123456789')
    console.log('   Status:', clientSearch.status)
    console.log('   Résultat:', clientSearch.data)
    console.log('')

    // 3. Test création de client
    console.log('3️⃣ Test création de client:')
    const clientCreate = await makeRequest('/api/clients/search', 'POST', {
      phone: '237123456789',
      firstName: 'Test',
      lastName: 'Client'
    })
    console.log('   Status:', clientCreate.status)
    console.log('   Résultat:', clientCreate.data)
    console.log('')

    // 4. Test recherche de boutique par WhatsApp
    console.log('4️⃣ Test recherche de boutique par WhatsApp:')
    const boutiqueSearch = await makeRequest('/api/boutiques/whatsapp?phone=237987654321')
    console.log('   Status:', boutiqueSearch.status)
    console.log('   Résultat:', boutiqueSearch.data)
    console.log('')

    // 5. Test parsing de message WhatsApp
    console.log('5️⃣ Test parsing de message WhatsApp:')
    const messageParse = await makeRequest('/api/whatsapp/parse-message', 'POST', {
      message: 'Coca 2 10000f\nPizza 1 15000\nPain 3'
    })
    console.log('   Status:', messageParse.status)
    console.log('   Résultat:', messageParse.data)
    console.log('')

    // 6. Test exemples de parsing
    console.log('6️⃣ Test exemples de parsing:')
    const examples = await makeRequest('/api/whatsapp/parse-message')
    console.log('   Status:', examples.status)
    console.log('   Résultat:', examples.data)
    console.log('')

    // 7. Test création de commande WhatsApp
    console.log('7️⃣ Test création de commande WhatsApp:')
    const orderCreate = await makeRequest('/api/orders/whatsapp', 'POST', {
      clientPhone: '237123456789',
      boutiquePhone: '237987654321',
      products: [
        { name: 'Coca', quantity: 2, price: '10000f' },
        { name: 'Pizza', quantity: 1, price: 15000 }
      ],
      notes: 'Commande test WhatsApp',
      deliveryAddress: '123 Test Street'
    })
    console.log('   Status:', orderCreate.status)
    console.log('   Résultat:', orderCreate.data)
    console.log('')

    console.log('✅ Tests terminés!')

  } catch (error) {
    console.error('❌ Erreur lors des tests:', error.message)
  }
}

// Exécuter les tests
testWhatsAppFeatures()
