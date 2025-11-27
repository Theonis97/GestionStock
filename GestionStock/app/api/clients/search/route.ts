import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'
import { ObjectId } from 'mongodb'

// GET /api/clients/search?phone= - Rechercher un client par numéro de téléphone
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    // Supprimer la variable user non utilisée
    await requireAuth(request)
    
    const { searchParams } = new URL(request.url)
    const phone = searchParams.get('phone')
    
    if (!phone || phone.trim().length < 8) {
      return NextResponse.json(
        { error: 'Le numéro de téléphone doit contenir au moins 8 caractères' },
        { status: 400 }
      )
    }

    console.log('🔍 Recherche de client par téléphone:', { phone })

    // Nettoyer le numéro de téléphone (supprimer espaces, tirets, etc.)
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '')
    
    // Recherche avec différentes variations du numéro
    const phoneVariations = [
      cleanPhone,
      `+${cleanPhone}`,
      `237${cleanPhone}`,
      `+237${cleanPhone}`,
      phone.trim()
    ]

    const client = await mongoClient.clients.findOne({
      $or: phoneVariations.map(phoneVar => ({
        phone: { $regex: phoneVar, $options: 'i' }
      }))
    })

    if (!client) {
      return NextResponse.json(
        { error: 'Client non trouvé avec ce numéro de téléphone' },
        { status: 404 }
      )
    }

    console.log(`✅ Client trouvé: ${client.firstName} ${client.lastName}`)
    
    return NextResponse.json({
      _id: client._id.toString(),
      firstName: client.firstName,
      lastName: client.lastName,
      email: client.email,
      phone: client.phone,
      address: client.address,
      isActive: client.isActive,
      createdAt: client.createdAt,
      updatedAt: client.updatedAt
    })

  } catch (error: any) {
    console.error('Erreur lors de la recherche du client:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la recherche du client' },
      { status: 500 }
    )
  }
}

// POST /api/clients/search - Créer ou trouver un client par téléphone
export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    // Supprimer la variable user non utilisée
    await requireAuth(request)
    const body = await request.json()
    
    const { phone, firstName, lastName, address } = body
    
    if (!phone || phone.trim().length < 8) {
      return NextResponse.json(
        { error: 'Le numéro de téléphone est obligatoire et doit contenir au moins 8 caractères' },
        { status: 400 }
      )
    }

    console.log('🔍 Recherche ou création de client:', { phone, firstName, lastName })

    // Nettoyer le numéro de téléphone
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '')
    
    // Rechercher le client existant
    const existingClient = await mongoClient.clients.findOne({
      phone: { $regex: cleanPhone, $options: 'i' }
    })

    if (existingClient) {
      console.log(`✅ Client existant trouvé: ${existingClient.firstName} ${existingClient.lastName}`)
      return NextResponse.json({
        _id: existingClient._id.toString(),
        firstName: existingClient.firstName,
        lastName: existingClient.lastName,
        email: existingClient.email,
        phone: existingClient.phone,
        address: existingClient.address,
        isActive: existingClient.isActive,
        createdAt: existingClient.createdAt,
        updatedAt: existingClient.updatedAt,
        isNew: false
      })
    }

    // Créer un nouveau client
    const clientData = {
      _id: new ObjectId(),
      firstName: firstName || 'Client',
      lastName: lastName || 'WhatsApp',
      email: '',
      phone: cleanPhone,
      address: address || '',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const result = await mongoClient.clients.insertOne(clientData)
    
    console.log(`✅ Nouveau client créé: ${clientData.firstName} ${clientData.lastName}`)
    
    return NextResponse.json({
      _id: result.insertedId.toString(),
      firstName: clientData.firstName,
      lastName: clientData.lastName,
      email: clientData.email,
      phone: clientData.phone,
      address: clientData.address,
      isActive: clientData.isActive,
      createdAt: clientData.createdAt,
      updatedAt: clientData.updatedAt,
      isNew: true
    }, { status: 201 })

  } catch (error: any) {
    console.error('Erreur lors de la recherche/création du client:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la recherche/création du client' },
      { status: 500 }
    )
  }
}
