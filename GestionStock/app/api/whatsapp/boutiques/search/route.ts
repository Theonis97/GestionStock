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

// GET /api/whatsapp/boutiques/search?phone= - Trouver une boutique par numéro WhatsApp (PUBLIC pour bots)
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
    const phone = searchParams.get('phone')
    
    if (!phone || phone.trim().length < 8) {
      return NextResponse.json(
        { error: 'Le numéro de téléphone WhatsApp est obligatoire' },
        { status: 400 }
      )
    }

    console.log('🔍 Recherche de boutique par WhatsApp:', { phone })

    // Nettoyer le numéro de téléphone
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '')
    
    // Rechercher la boutique
    const boutique = await mongoClient.boutiques.findOne({
      boutiquePhone: cleanPhone,
      isActive: true
    })

    if (!boutique) {
      return NextResponse.json(
        { error: 'Boutique non trouvée avec ce numéro WhatsApp' },
        { status: 404 }
      )
    }

    console.log(`✅ Boutique trouvée: ${boutique.name}`)
    
    return NextResponse.json({
      _id: boutique._id.toString(),
      name: boutique.name,
      email: boutique.email,
      address: boutique.address,
      phone: boutique.phone,
      boutiquePhone: boutique.boutiquePhone,
      description: boutique.description,
      isActive: boutique.isActive,
      createdAt: boutique.createdAt,
      updatedAt: boutique.updatedAt
    })

  } catch (error: unknown) {
    console.error('Erreur lors de la recherche de la boutique:', error)
    
    return NextResponse.json(
      { error: 'Erreur lors de la recherche de la boutique' },
      { status: 500 }
    )
  }
}
