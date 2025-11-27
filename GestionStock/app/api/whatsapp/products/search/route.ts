import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'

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

// GET /api/whatsapp/products/search?query= - Rechercher des produits par nom (PUBLIC pour bots)
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    
    // Vérifier l'authentification WhatsApp
    const isWhatsAppAuth = await verifyWhatsAppAuth(request)
    if (!isWhatsAppAuth) {
      return NextResponse.json(
        { error: 'Authentification WhatsApp requise' },
        { status: 401 }
      )
    }
    
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('query')
    const limit = parseInt(searchParams.get('limit') || '10')
    
    if (!query || query.trim().length < 2) {
      return NextResponse.json(
        { error: 'La requête doit contenir au moins 2 caractères' },
        { status: 400 }
      )
    }

    console.log('🔍 Recherche de produits (WhatsApp):', { query, limit })

    // Recherche insensible à la casse avec regex
    const searchRegex = new RegExp(query.trim(), 'i')
    
    const products = await mongoClient.warehouseProducts.find({
      $or: [
        { name: searchRegex },
        { description: searchRegex }
      ],
      currentStock: { $gt: 0 } // Seulement les produits en stock
    })
    .limit(limit)
    .sort({ name: 1 })
    .toArray()

    // Enrichir avec les informations de catégorie
    const enrichedProducts = await Promise.all(
      products.map(async (product) => {
        const category = product.categoryId 
          ? await mongoClient.categories.findOne({ _id: product.categoryId })
          : null

        return {
          _id: product._id.toString(),
          name: product.name,
          description: product.description,
          price: product.price,
          unit: product.unit,
          currentStock: product.currentStock,
          minStock: product.minStock,
          maxStock: product.maxStock,
          imageUrl: product.imageUrl,
          category: category ? {
            _id: category._id.toString(),
            name: category.name
          } : null,
          createdAt: product.createdAt,
          updatedAt: product.updatedAt
        }
      })
    )

    console.log(`✅ ${enrichedProducts.length} produits trouvés pour "${query}"`)
    
    return NextResponse.json({
      products: enrichedProducts,
      query,
      total: enrichedProducts.length,
      limit
    })

  } catch (error: unknown) {
    console.error('Erreur lors de la recherche de produits:', error)
    
    return NextResponse.json(
      { error: 'Erreur lors de la recherche de produits' },
      { status: 500 }
    )
  }
}
