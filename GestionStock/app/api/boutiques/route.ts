import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'
import { ObjectId } from 'mongodb'
import { attachOrganization, buildOrganizationFilter } from '@/lib/tenant'
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)

    const filter = buildOrganizationFilter(user, { isActive: true })
    const boutiques = await mongoClient.boutiques.find(filter).sort({ createdAt: -1 }).toArray()

    const enrichedBoutiques = await Promise.all(
      boutiques.map(async (boutique) => {
        try {
          const orgFilter = buildOrganizationFilter(user, { boutiqueId: boutique._id })
          const [stockItemsCount, assignmentsCount, usersCount] = await Promise.all([
            mongoClient.stockItems.countDocuments(orgFilter),
            mongoClient.stockAssignments.countDocuments(orgFilter),
            mongoClient.users.countDocuments({ ...orgFilter })
          ])

          return {
            ...boutique,
            stockItemsCount,
            assignmentsCount,
            usersCount
          }
        } catch (error) {
          console.error(`Erreur enrichissement boutique ${boutique.name}:`, error)
          return {
            ...boutique,
            stockItemsCount: 0,
            assignmentsCount: 0,
            usersCount: 0
          }
        }
      })
    )

    return NextResponse.json(enrichedBoutiques)
  } catch (error) {
    console.error('Erreur lors de la récupération des boutiques:', error)
    return NextResponse.json({ error: 'Erreur lors de la récupération des boutiques' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    if (user.role !== 'ADMIN' && user.role !== 'GESTIONNAIRE_STOCK') {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      )
    }

    const data = await request.json()
    const { name, email, address, phone, description } = data

    if (!name || !email) {
      return NextResponse.json(
        { error: 'Le nom et l\'email sont requis' },
        { status: 400 }
      )
    }

    const boutiqueData = attachOrganization(user, {
      _id: new ObjectId(),
      name,
      email,
      address,
      phone,
      description,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    })

    const boutique = await mongoClient.boutiques.insertOne(boutiqueData)

    return NextResponse.json(boutique, { status: 201 })
  } catch (error) {
    console.error('Erreur lors de la création de la boutique:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la création de la boutique' },
      { status: 500 }
    )
  }
}
