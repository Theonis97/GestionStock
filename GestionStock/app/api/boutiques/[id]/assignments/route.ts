import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    
    // Vérifier que l'utilisateur a accès à cette boutique
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && user.boutiqueId !== id) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
    }
    
    // Récupérer les assignments pour cette boutique
    const assignments = await mongoClient.stockAssignments.find({ 
      boutiqueId: new ObjectId(id) 
    }).sort({ createdAt: -1 }).toArray()

    // Enrichir les données avec les informations des produits et utilisateurs
    const enrichedAssignments = await Promise.all(
      assignments.map(async (assignment) => {
        const [product, assignedByUser] = await Promise.all([
          mongoClient.warehouseProducts.findOne({ _id: assignment.warehouseProductId }),
          mongoClient.users.findOne({ _id: assignment.assignedById })
        ])

        // Récupérer la catégorie du produit si elle existe
        let category = null
        if (product?.categoryId) {
          category = await mongoClient.categories.findOne({ _id: product.categoryId })
        }

        return {
          _id: assignment._id.toString(),
          quantity: assignment.quantity,
          status: assignment.status,
          notes: assignment.notes,
          createdAt: assignment.createdAt,
          updatedAt: assignment.updatedAt,
          warehouseProduct: product ? {
            _id: product._id.toString(),
            name: product.name,
            unit: product.unit,
            price: product.price,
            category: category ? {
              _id: category._id.toString(),
              name: category.name
            } : null
          } : null,
          assignedBy: assignedByUser ? {
            _id: assignedByUser._id.toString(),
            firstName: assignedByUser.firstName,
            lastName: assignedByUser.lastName,
            email: assignedByUser.email
          } : null
        }
      })
    )

    return NextResponse.json(enrichedAssignments)
  } catch (error: any) {
    console.error('Erreur lors de la récupération des assignments:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des assignments' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    
    // Seuls les admins et gestionnaires de stock peuvent créer des assignments
    if (user.role !== 'ADMIN' && user.role !== 'GESTIONNAIRE_STOCK') {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
    }
    
    const body = await request.json()
    const { warehouseProductId, quantity, notes } = body

    if (!warehouseProductId || !quantity || quantity <= 0) {
      return NextResponse.json({ error: 'Données invalides' }, { status: 400 })
    }

    // Vérifier que la boutique existe
    const boutique = await mongoClient.boutiques.findOne({ _id: new ObjectId(id) })
    if (!boutique) {
      return NextResponse.json({ error: 'Boutique non trouvée' }, { status: 404 })
    }

    // Vérifier que le produit existe
    const product = await mongoClient.warehouseProducts.findOne({ _id: new ObjectId(warehouseProductId) })
    if (!product) {
      return NextResponse.json({ error: 'Produit non trouvé' }, { status: 404 })
    }

    // Créer l'assignment
    const assignmentData = {
      _id: new ObjectId(),
      quantity: parseInt(quantity),
      status: 'PENDING' as any,
      notes: notes || null,
      warehouseProductId: new ObjectId(warehouseProductId),
      boutiqueId: new ObjectId(id),
      assignedById: new ObjectId(user.id),
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const result = await mongoClient.stockAssignments.insertOne(assignmentData)

    return NextResponse.json({
      message: 'Assignment créé avec succès',
      assignment: {
        ...assignmentData,
        _id: result.insertedId.toString()
      }
    }, { status: 201 })

  } catch (error: any) {
    console.error('Erreur lors de la création de l\'assignment:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la création de l\'assignment' },
      { status: 500 }
    )
  }
}