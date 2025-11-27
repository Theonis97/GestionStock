import { NextRequest, NextResponse } from 'next/server'
import { PriceParser } from '@/lib/priceParser'

// Fonction pour vérifier l'authentification WhatsApp
async function verifyWhatsAppAuth(request: NextRequest): Promise<boolean> {
  const whatsappApiKey = request.headers.get('x-whatsapp-api-key')
  const expectedApiKey = process.env.WHATSAPP_API_KEY || 'whatsapp-bot-key-2024'
  
  if (whatsappApiKey === expectedApiKey) {
    return true
  }
  
  const authHeader = request.headers.get('authorization')
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7)
    if (token === 'whatsapp-bot-token-2024') {
      return true
    }
  }
  
  return false
}

// POST /api/whatsapp/parse-message - Parser un message WhatsApp pour extraire les produits (PUBLIC pour bots)
export async function POST(request: NextRequest) {
  try {
    // Vérifier l'authentification WhatsApp
    const isWhatsAppAuth = await verifyWhatsAppAuth(request)
    if (!isWhatsAppAuth) {
      return NextResponse.json(
        { error: 'Authentification WhatsApp requise' },
        { status: 401 }
      )
    }
    
    const body = await request.json()
    
    const { message } = body

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'Le message est obligatoire' },
        { status: 400 }
      )
    }

    console.log('📱 Parsing message WhatsApp:', { message })

    // Parser les produits depuis le message
    const products = PriceParser.parseProductsFromWhatsApp(message)

    if (products.length === 0) {
      return NextResponse.json(
        { error: 'Aucun produit valide trouvé dans le message' },
        { status: 400 }
      )
    }

    // Calculer le total si tous les prix sont fournis
    const totalAmount = products.reduce((sum, product) => {
      return sum + (product.price ? product.price * product.quantity : 0)
    }, 0)

    const hasAllPrices = products.every(product => product.price !== undefined)

    console.log(`✅ ${products.length} produits parsés`)

    return NextResponse.json({
      products,
      totalAmount: hasAllPrices ? totalAmount : null,
      hasAllPrices,
      message: 'Produits parsés avec succès'
    })

  } catch (error: unknown) {
    console.error('Erreur lors du parsing du message WhatsApp:', error)
    
    return NextResponse.json(
      { error: 'Erreur lors du parsing du message' },
      { status: 500 }
    )
  }
}

// GET /api/whatsapp/parse-message - Exemples de messages WhatsApp (PUBLIC pour bots)
export async function GET(request: NextRequest) {
  try {
    // Vérifier l'authentification WhatsApp
    const isWhatsAppAuth = await verifyWhatsAppAuth(request)
    if (!isWhatsAppAuth) {
      return NextResponse.json(
        { error: 'Authentification WhatsApp requise' },
        { status: 401 }
      )
    }

    const examples = [
      {
        message: "Coca 2 10000f\nPizza 1 15000\nPain 3",
        description: "Commande avec prix explicites"
      },
      {
        message: "Coca 2\nPizza 1\nPain 3",
        description: "Commande sans prix (utilisera les prix du catalogue)"
      },
      {
        message: "Coca 2 10k\nPizza 1 15k\nPain 3",
        description: "Commande avec prix en format k (milliers)"
      },
      {
        message: "Coca 2 10000 FCFA\nPizza 1 15000 CFA\nPain 3",
        description: "Commande avec devise explicite"
      }
    ]

    return NextResponse.json({
      examples,
      format: "Format attendu: 'NomProduit Quantité [Prix]' par ligne",
      priceFormats: [
        "10000f",
        "10k",
        "10000 FCFA", 
        "10000 CFA",
        "10.5k",
        "1.5m"
      ]
    })

  } catch (error: unknown) {
    console.error('Erreur lors de la récupération des exemples:', error)
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des exemples' },
      { status: 500 }
    )
  }
}