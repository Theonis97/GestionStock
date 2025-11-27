import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'

// GET /api/boutiques/whatsapp?phone= - Trouver une boutique par numéro WhatsApp
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    // Supprimer la variable user non utilisée
    await requireAuth(request)
    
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

  } catch (error: any) {
    console.error('Erreur lors de la recherche de la boutique:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la recherche de la boutique' },
      { status: 500 }
    )
  }
}
