// Test simple des nouveaux endpoints WhatsApp
const http = require('http')

const BASE_URL = 'http://localhost:3000'

function makeRequest(path, method = 'GET', data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json'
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

async function testEndpoints() {
  console.log('🧪 Test des nouveaux endpoints WhatsApp...\n')

  try {
    // Test 1: Recherche de produits (sans auth pour tester l'erreur)
    console.log('1️⃣ Test recherche de produits (sans auth):')
    const productSearch = await makeRequest('/api/products/search?query=coca&limit=5')
    console.log('   Status:', productSearch.status)
    console.log('   Résultat:', productSearch.data.error || 'Succès')
    console.log('')

    // Test 2: Parsing de message (sans auth pour tester l'erreur)
    console.log('2️⃣ Test parsing de message (sans auth):')
    const messageParse = await makeRequest('/api/whatsapp/parse-message', 'POST', {
      message: 'Coca 2 10000f\nPizza 1 15000\nPain 3'
    })
    console.log('   Status:', messageParse.status)
    console.log('   Résultat:', messageParse.data.error || 'Succès')
    console.log('')

    // Test 3: Recherche de boutique (sans auth pour tester l'erreur)
    console.log('3️⃣ Test recherche de boutique (sans auth):')
    const boutiqueSearch = await makeRequest('/api/boutiques/whatsapp?phone=237987654321')
    console.log('   Status:', boutiqueSearch.status)
    console.log('   Résultat:', boutiqueSearch.data.error || 'Succès')
    console.log('')

    // Test 4: Recherche de client (sans auth pour tester l'erreur)
    console.log('4️⃣ Test recherche de client (sans auth):')
    const clientSearch = await makeRequest('/api/clients/search?phone=237123456789')
    console.log('   Status:', clientSearch.status)
    console.log('   Résultat:', clientSearch.data.error || 'Succès')
    console.log('')

    console.log('✅ Tests terminés!')
    console.log('📝 Note: Les erreurs 401 sont normales car nous testons sans authentification')
    console.log('🔐 Pour tester avec authentification, utilisez un token valide dans les headers')

  } catch (error) {
    console.error('❌ Erreur lors des tests:', error.message)
  }
}

// Exécuter les tests
testEndpoints()
