import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { DeliveryStatus } from '@/lib/models';

// GET /api/deliveries/[id] - Récupérer une livraison spécifique
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    
    console.log('📦 Récupération de la livraison:', { deliveryId: id })

    const delivery = await mongoClient.deliveries.findOne({ _id: new ObjectId(id) })

    if (!delivery) {
      return NextResponse.json(
        { error: 'Livraison non trouvée' },
        { status: 404 }
      )
    }

    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && user.boutiqueId !== delivery.boutiqueId?.toString()) {
      return NextResponse.json(
        { error: 'Accès non autorisé à cette livraison' },
        { status: 403 }
      )
    }

    // Enrichir les données avec les informations des boutiques, livreurs et produits
    const [boutique, deliveryPerson, items] = await Promise.all([
      delivery.boutiqueId ? mongoClient.boutiques.findOne({ _id: delivery.boutiqueId }) : null,
      delivery.deliveryPersonId ? mongoClient.users.findOne({ _id: delivery.deliveryPersonId }) : null,
      mongoClient.deliveryItems.find({ deliveryId: new ObjectId(id) }).toArray()
    ])

    // Enrichir les items avec les informations des produits
    const enrichedItems = await Promise.all(
      items.map(async (item) => {
        const [warehouseProduct, category] = await Promise.all([
          mongoClient.warehouseProducts.findOne({ _id: item.warehouseProductId }),
          item.warehouseProductId ? mongoClient.categories.findOne({ _id: item.warehouseProductId }) : null
        ])

        return {
          _id: item._id.toString(),
          quantity: item.quantity,
          deliveredQuantity: item.deliveredQuantity,
          returnedQuantity: item.returnedQuantity,
          warehouseProduct: warehouseProduct ? {
            _id: warehouseProduct._id.toString(),
            name: warehouseProduct.name,
            unit: warehouseProduct.unit,
            imageUrl: warehouseProduct.imageUrl,
            category: category ? {
              name: category.name
            } : null
          } : null
        }
      })
    )

    const deliveryResponse = {
      _id: delivery._id.toString(),
      status: delivery.status,
      deliveryDate: delivery.deliveryDate,
      returnDate: delivery.returnDate,
      notes: delivery.notes,
      returnNotes: delivery.returnNotes,
      createdAt: delivery.createdAt,
      updatedAt: delivery.updatedAt,
      boutique: boutique ? {
        _id: boutique._id.toString(),
        name: boutique.name
      } : null,
      deliveryPerson: deliveryPerson ? {
        _id: deliveryPerson._id.toString(),
        firstName: deliveryPerson.firstName,
        lastName: deliveryPerson.lastName,
        phone: deliveryPerson.phone
      } : null,
      items: enrichedItems
    }

    console.log('✅ Livraison trouvée:', deliveryResponse._id)
    return NextResponse.json(deliveryResponse)

  } catch (error: any) {
    console.error('Erreur lors de la récupération de la livraison:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération de la livraison' },
      { status: 500 }
    )
  }
}

// PUT /api/deliveries/[id] - Mettre à jour le statut d'une livraison
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    const body = await request.json()
    
    console.log('📦 Mise à jour de la livraison:', { deliveryId: id, data: body })
    
    const {
      status,
      deliveryDate,
      notes,
      items
    } = body

    // Vérifier que la livraison existe
    const existingDelivery = await mongoClient.deliveries.findOne({ _id: new ObjectId(id) })

    if (!existingDelivery) {
      return NextResponse.json(
        { error: 'Livraison non trouvée' },
        { status: 404 }
      )
    }

    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && user.boutiqueId !== existingDelivery.boutiqueId?.toString()) {
      return NextResponse.json(
        { error: 'Accès non autorisé à cette livraison' },
        { status: 403 }
      )
    }

    // Mettre à jour les informations de base de la livraison
    const updateData: any = {
      updatedAt: new Date()
    }

    if (status) updateData.status = status
    if (deliveryDate) updateData.deliveryDate = new Date(deliveryDate)
    if (notes) updateData.notes = notes

    await mongoClient.deliveries.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    )

    // Si des articles sont fournis (pour les retours), les mettre à jour
    if (items && Array.isArray(items)) {
      for (const item of items) {
        const itemUpdateData: any = {}
        
        if (item.deliveredQuantity !== undefined) {
          itemUpdateData.deliveredQuantity = item.deliveredQuantity
        }
        if (item.returnedQuantity !== undefined) {
          itemUpdateData.returnedQuantity = item.returnedQuantity
        }

        if (Object.keys(itemUpdateData).length > 0) {
          await mongoClient.deliveryItems.updateOne(
            { _id: new ObjectId(item.id) },
            { $set: itemUpdateData }
          )

          // Si c'est un retour, remettre le stock retourné dans le dépôt
          if (item.returnedQuantity > 0) {
            await mongoClient.warehouseProducts.updateOne(
              { _id: new ObjectId(item.warehouseProductId) },
              { $inc: { currentStock: item.returnedQuantity } }
            )
          }
        }
      }
    }

    // Récupérer la livraison complète mise à jour
    const updatedDelivery = await mongoClient.deliveries.findOne({ _id: new ObjectId(id) })

    if (!updatedDelivery) {
      return NextResponse.json(
        { error: 'Erreur lors de la mise à jour de la livraison' },
        { status: 500 }
      )
    }

    console.log('✅ Livraison mise à jour:', updatedDelivery._id.toString())
    return NextResponse.json({
      _id: updatedDelivery._id.toString(),
      status: updatedDelivery.status,
      deliveryDate: updatedDelivery.deliveryDate,
      notes: updatedDelivery.notes,
      updatedAt: updatedDelivery.updatedAt
    })

  } catch (error: any) {
    console.error('Erreur lors de la mise à jour de la livraison:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour de la livraison' },
      { status: 500 }
    )
  }
}

// DELETE /api/deliveries/[id] - Annuler une livraison
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    
    console.log('🗑️ Annulation de la livraison:', { deliveryId: id })

    // Vérifier que la livraison existe
    const existingDelivery = await mongoClient.deliveries.findOne({ _id: new ObjectId(id) })

    if (!existingDelivery) {
      return NextResponse.json(
        { error: 'Livraison non trouvée' },
        { status: 404 }
      )
    }

    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && user.boutiqueId !== existingDelivery.boutiqueId?.toString()) {
      return NextResponse.json(
        { error: 'Accès non autorisé à cette livraison' },
        { status: 403 }
      )
    }

    // Récupérer les items de la livraison
    const items = await mongoClient.deliveryItems.find({ deliveryId: new ObjectId(id) }).toArray()

    // Remettre le stock pour chaque article
    for (const item of items) {
      await mongoClient.warehouseProducts.updateOne(
        { _id: item.warehouseProductId },
        { $inc: { currentStock: item.quantity } }
      )
    }

    // Marquer la livraison comme annulée
    await mongoClient.deliveries.updateOne(
      { _id: new ObjectId(id) },
      { 
        $set: { 
          status: DeliveryStatus.CANCELLED,
          updatedAt: new Date()
        } 
      }
    )

    console.log('✅ Livraison annulée:', id)
    return NextResponse.json({
      success: true,
      message: 'Livraison annulée avec succès'
    })

  } catch (error: any) {
    console.error('Erreur lors de l\'annulation de la livraison:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de l\'annulation de la livraison' },
      { status: 500 }
    )
  }
}