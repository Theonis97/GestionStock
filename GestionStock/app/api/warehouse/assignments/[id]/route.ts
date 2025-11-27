import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { AssignmentStatus } from '@/lib/models';

// GET /api/warehouse/assignments/[id] - Récupérer une affectation spécifique
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params

    // Vérifier les permissions
    if (user.role !== 'ADMIN' && user.role !== 'GESTIONNAIRE_STOCK') {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      )
    }

    const assignment = await mongoClient.stockAssignments.findOne({ _id: new ObjectId(id) })

    if (!assignment) {
      return NextResponse.json(
        { error: 'Affectation non trouvée' },
        { status: 404 }
      )
    }

    // Enrichir les données avec les informations du produit, boutique et utilisateur
    const [warehouseProduct, boutique, assignedBy, category] = await Promise.all([
      mongoClient.warehouseProducts.findOne({ _id: assignment.warehouseProductId }),
      mongoClient.boutiques.findOne({ _id: assignment.boutiqueId }),
      mongoClient.users.findOne({ _id: assignment.assignedById }),
      assignment.warehouseProductId ? mongoClient.categories.findOne({ _id: assignment.warehouseProductId }) : null
    ])

    const assignmentResponse = {
      _id: assignment._id.toString(),
      quantity: assignment.quantity,
      status: assignment.status,
      notes: assignment.notes,
      createdAt: assignment.createdAt,
      updatedAt: assignment.updatedAt,
      warehouseProduct: warehouseProduct ? {
        _id: warehouseProduct._id.toString(),
        name: warehouseProduct.name,
        unit: warehouseProduct.unit,
        currentStock: warehouseProduct.currentStock,
        category: category ? {
          name: category.name
        } : null
      } : null,
      boutique: boutique ? {
        _id: boutique._id.toString(),
        name: boutique.name,
        address: boutique.address
      } : null,
      assignedBy: assignedBy ? {
        _id: assignedBy._id.toString(),
        firstName: assignedBy.firstName,
        lastName: assignedBy.lastName,
        email: assignedBy.email
      } : null
    }

    return NextResponse.json(assignmentResponse)
  } catch (error: any) {
    console.error('Erreur lors de la récupération de l\'affectation:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération de l\'affectation' },
      { status: 500 }
    )
  }
}

// PUT /api/warehouse/assignments/[id] - Mettre à jour le statut d'une affectation
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    const body = await request.json()
    const { status, notes } = body

    // Vérifier les permissions
    if (user.role !== 'ADMIN' && user.role !== 'GESTIONNAIRE_STOCK') {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      )
    }

    // Vérifier que l'affectation existe
    const existingAssignment = await mongoClient.stockAssignments.findOne({ _id: new ObjectId(id) })

    if (!existingAssignment) {
      return NextResponse.json(
        { error: 'Affectation non trouvée' },
        { status: 404 }
      )
    }

    // Validation du statut
    const validStatuses = [AssignmentStatus.PENDING, AssignmentStatus.APPROVED, AssignmentStatus.COMPLETED, AssignmentStatus.REJECTED]
    if (status && !validStatuses.includes(status as AssignmentStatus)) {
      return NextResponse.json(
        { error: 'Statut invalide' },
        { status: 400 }
      )
    }

    // Si on approuve l'affectation, créer le stock dans la boutique
    if (status === AssignmentStatus.APPROVED && existingAssignment.status === AssignmentStatus.PENDING) {
      // Vérifier s'il y a déjà du stock pour ce produit dans cette boutique
      const existingStock = await mongoClient.stockItems.findOne({ 
        warehouseProductId: existingAssignment.warehouseProductId,
        boutiqueId: existingAssignment.boutiqueId
      })

      if (existingStock) {
        // Mettre à jour le stock existant
        await mongoClient.stockItems.updateOne(
          { _id: existingStock._id }, 
          { 
            $inc: { quantity: existingAssignment.quantity },
            $set: { updatedAt: new Date() }
          }
        )
      } else {
        // Créer un nouveau stock
        const stockItemData = {
          _id: new ObjectId(),
          warehouseProductId: existingAssignment.warehouseProductId,
          boutiqueId: existingAssignment.boutiqueId,
          quantity: existingAssignment.quantity,
          reservedQuantity: 0,
          createdAt: new Date(),
          updatedAt: new Date()
        }
        await mongoClient.stockItems.insertOne(stockItemData)
      }
    }

    // Mettre à jour l'affectation
    const updateData: any = {
      updatedAt: new Date()
    }

    if (status) {
      updateData.status = status
    }

    if (notes !== undefined) {
      updateData.notes = notes
    }

    await mongoClient.stockAssignments.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    )

    return NextResponse.json({
      _id: id,
      status: status || existingAssignment.status,
      notes: notes !== undefined ? notes : existingAssignment.notes,
      updatedAt: updateData.updatedAt
    })
  } catch (error: any) {
    console.error('Erreur lors de la mise à jour de l\'affectation:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour de l\'affectation' },
      { status: 500 }
    )
  }
}

// DELETE /api/warehouse/assignments/[id] - Supprimer une affectation
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params

    // Vérifier les permissions
    if (user.role !== 'ADMIN' && user.role !== 'GESTIONNAIRE_STOCK') {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      )
    }

    // Vérifier que l'affectation existe
    const existingAssignment = await mongoClient.stockAssignments.findOne({ _id: new ObjectId(id) })

    if (!existingAssignment) {
      return NextResponse.json(
        { error: 'Affectation non trouvée' },
        { status: 404 }
      )
    }

    // Ne pas permettre la suppression d'une affectation déjà complétée
    if (existingAssignment.status === AssignmentStatus.COMPLETED) {
      return NextResponse.json(
        { error: 'Impossible de supprimer une affectation déjà complétée' },
        { status: 400 }
      )
    }

    await mongoClient.stockAssignments.deleteOne({ _id: new ObjectId(id) })

    return NextResponse.json({ message: 'Affectation supprimée avec succès' })
  } catch (error: any) {
    console.error('Erreur lors de la suppression de l\'affectation:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la suppression de l\'affectation' },
      { status: 500 }
    )
  }
}