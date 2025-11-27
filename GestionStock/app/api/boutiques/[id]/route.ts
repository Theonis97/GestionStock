import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { buildOrganizationFilter } from '@/lib/tenant';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params

    const boutiqueFilter = buildOrganizationFilter(user, { _id: new ObjectId(id) })
    const boutique = await mongoClient.boutiques.findOne(boutiqueFilter)

    if (!boutique) {
      return NextResponse.json(
        { error: 'Boutique non trouvée' },
        { status: 404 }
      )
    }

    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && user.boutiqueId !== id) {
      return NextResponse.json(
        { error: 'Accès non autorisé à cette boutique' },
        { status: 403 }
      )
    }

    // Récupérer les utilisateurs de cette boutique (de l'organisation)
    const usersFilter = buildOrganizationFilter(user, { boutiqueId: new ObjectId(id) })
    const users = await mongoClient.users.find(usersFilter).toArray()

    // Récupérer les statistiques (de l'organisation)
    const stockItemsFilter = buildOrganizationFilter(user, { boutiqueId: new ObjectId(id) })
    const assignmentsFilter = buildOrganizationFilter(user, { boutiqueId: new ObjectId(id) })
    const [stockItemsCount, assignmentsCount] = await Promise.all([
      mongoClient.stockItems.countDocuments(stockItemsFilter),
      mongoClient.stockAssignments.countDocuments(assignmentsFilter)
    ])

    const boutiqueResponse = {
      _id: boutique._id.toString(),
      name: boutique.name,
      email: boutique.email,
      address: boutique.address,
      phone: boutique.phone,
      description: boutique.description,
      isActive: boutique.isActive,
      createdAt: boutique.createdAt,
      updatedAt: boutique.updatedAt,
      users: users.map(user => ({
        _id: user._id.toString(),
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role
      })),
      _count: {
        stockItems: stockItemsCount,
        assignments: assignmentsCount
      }
    }

    return NextResponse.json(boutiqueResponse)
  } catch (error: any) {
    console.error('Erreur lors de la récupération de la boutique:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération de la boutique' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    const body = await request.json()
    const { name, email, address, phone, description } = body

    if (!name || !email) {
      return NextResponse.json(
        { error: 'Le nom et l\'email sont obligatoires' },
        { status: 400 }
      )
    }

    // Vérifier que la boutique existe et appartient à l'organisation
    const existingBoutiqueFilter = buildOrganizationFilter(user, { _id: new ObjectId(id) })
    const existingBoutique = await mongoClient.boutiques.findOne(existingBoutiqueFilter)

    if (!existingBoutique) {
      return NextResponse.json(
        { error: 'Boutique non trouvée' },
        { status: 404 }
      )
    }

    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && user.boutiqueId !== id) {
      return NextResponse.json(
        { error: 'Accès non autorisé à cette boutique' },
        { status: 403 }
      )
    }

    const updatedBoutique = await mongoClient.boutiques.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          name,
          email,
          address,
          phone,
          description,
          updatedAt: new Date()
        }
      }
    )

    if (updatedBoutique.modifiedCount === 0) {
      return NextResponse.json(
        { error: 'Aucune modification effectuée' },
        { status: 400 }
      )
    }

    // Récupérer la boutique mise à jour
    const updatedBoutiqueFilter = buildOrganizationFilter(user, { _id: new ObjectId(id) })
    const updatedBoutiqueData = await mongoClient.boutiques.findOne(updatedBoutiqueFilter)

    return NextResponse.json({
      _id: updatedBoutiqueData?._id.toString(),
      ...updatedBoutiqueData
    })
  } catch (error: any) {
    console.error('Erreur lors de la mise à jour de la boutique:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour de la boutique' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params

    // Vérifier que la boutique existe et appartient à l'organisation
    const existingBoutiqueFilter = buildOrganizationFilter(user, { _id: new ObjectId(id) })
    const existingBoutique = await mongoClient.boutiques.findOne(existingBoutiqueFilter)

    if (!existingBoutique) {
      return NextResponse.json(
        { error: 'Boutique non trouvée' },
        { status: 404 }
      )
    }

    // Vérifier les permissions (seuls ADMIN et GESTIONNAIRE_STOCK peuvent supprimer)
    if (user.role !== 'ADMIN' && user.role !== 'GESTIONNAIRE_STOCK') {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      )
    }

    // Supprimer la boutique
    const result = await mongoClient.boutiques.deleteOne({ _id: new ObjectId(id) })

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: 'Erreur lors de la suppression' },
        { status: 500 }
      )
    }

    return NextResponse.json({ message: 'Boutique supprimée avec succès' })
  } catch (error: any) {
    console.error('Erreur lors de la suppression de la boutique:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la suppression de la boutique' },
      { status: 500 }
    )
  }
}