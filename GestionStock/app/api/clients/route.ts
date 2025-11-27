import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb'
import { buildOrganizationFilter, attachOrganization } from '@/lib/tenant'

export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    // Vérifier les permissions - tous les rôles peuvent voir les clients
    const filter = buildOrganizationFilter(user, { isActive: true })
    const clients = await mongoClient.clients.find(filter).sort({ createdAt: -1 }).toArray()

    // Convertir les IDs en string pour le frontend
    const clientsResponse = clients.map(client => ({
      _id: client._id.toString(),
      firstName: client.firstName,
      lastName: client.lastName,
      email: client.email,
      phone: client.phone,
      address: client.address,
      isActive: client.isActive,
      createdAt: client.createdAt,
      updatedAt: client.updatedAt
    }))

    return NextResponse.json(clientsResponse)
  } catch (error: any) {
    console.error('Erreur lors de la récupération des clients:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des clients' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    const body = await request.json()
    const { firstName, lastName, email, phone, address } = body

    if (!firstName || !lastName || !phone) {
      return NextResponse.json(
        { error: 'Prénom, nom et téléphone sont obligatoires' },
        { status: 400 }
      )
    }

    const clientData = attachOrganization(user, {
      _id: new ObjectId(),
      firstName,
      lastName,
      email: email || null,
      phone,
      address: address || null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    })

    const result = await mongoClient.clients.insertOne(clientData)

    return NextResponse.json({
      _id: result.insertedId.toString(),
      firstName: clientData.firstName,
      lastName: clientData.lastName,
      email: clientData.email,
      phone: clientData.phone,
      address: clientData.address,
      isActive: clientData.isActive,
      createdAt: clientData.createdAt,
      updatedAt: clientData.updatedAt
    }, { status: 201 })
  } catch (error: any) {
    console.error('Erreur lors de la création du client:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la création du client' },
      { status: 500 }
    )
  }
}
