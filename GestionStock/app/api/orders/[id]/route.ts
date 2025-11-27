import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { OrderStatus } from '@/lib/models';

// GET /api/orders/:id - Récupérer une commande spécifique
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params

    const order = await mongoClient.orders.findOne({ _id: new ObjectId(id) })

    if (!order) {
      return NextResponse.json({ error: 'Commande non trouvée' }, { status: 404 })
    }

    // Vérifier les permissions
    if (user.role === 'LIVREUR') {
      const orderAssignedToId = order.assignedToId?.toString()
      if (orderAssignedToId !== user.id && orderAssignedToId !== user._id?.toString()) {
        return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
      }
    }

    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && user.boutiqueId && order.boutiqueId?.toString() !== user.boutiqueId) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    // Enrichir avec les données associées
    const [client, boutique, assignedTo, items] = await Promise.all([
      mongoClient.clients.findOne({ _id: order.clientId }),
      mongoClient.boutiques.findOne({ _id: order.boutiqueId }),
      order.assignedToId ? mongoClient.users.findOne({ _id: order.assignedToId }) : null,
      mongoClient.orderItems.find({ orderId: order._id }).toArray()
    ])

    const enrichedItems = await Promise.all(
      items.map(async (item) => {
        const warehouseProduct = await mongoClient.warehouseProducts.findOne({ _id: item.warehouseProductId })
        return {
          ...item,
          warehouseProduct: warehouseProduct ? {
            _id: warehouseProduct._id.toString(),
            name: warehouseProduct.name,
            imageUrl: warehouseProduct.imageUrl,
            unit: warehouseProduct.unit
          } : null
        }
      })
    )

    return NextResponse.json({
      _id: order._id.toString(),
      orderNumber: order.orderNumber,
      status: order.status,
      source: order.source,
      totalAmount: order.totalAmount,
      notes: order.notes,
      deliveryAddress: order.deliveryAddress,
      deliveryNotes: order.deliveryNotes,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      client: client ? {
        _id: client._id.toString(),
        firstName: client.firstName,
        lastName: client.lastName,
        phone: client.phone,
        address: client.address
      } : null,
      boutique: boutique ? {
        _id: boutique._id.toString(),
        name: boutique.name,
        address: boutique.address
      } : null,
      assignedTo: assignedTo ? {
        _id: assignedTo._id.toString(),
        firstName: assignedTo.firstName,
        lastName: assignedTo.lastName,
        phone: assignedTo.phone
      } : null,
      items: enrichedItems
    })
  } catch (error: any) {
    console.error('Erreur lors de la récupération de la commande:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération de la commande' },
      { status: 500 }
    )
  }
}

// PATCH /api/orders/:id - Mettre à jour une commande
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    const body = await request.json()

    const order = await mongoClient.orders.findOne({ _id: new ObjectId(id) })

    if (!order) {
      return NextResponse.json({ error: 'Commande non trouvée' }, { status: 404 })
    }

    // Vérifier les permissions
    if (user.role === 'LIVREUR') {
      // Le livreur ne peut modifier que ses propres commandes
      const orderAssignedToId = order.assignedToId?.toString()
      if (orderAssignedToId !== user.id && orderAssignedToId !== user._id?.toString()) {
        return NextResponse.json({ error: 'Vous ne pouvez modifier que vos propres commandes' }, { status: 403 })
      }
      
      // Le livreur peut seulement marquer comme DELIVERED
      if (body.status && body.status !== 'DELIVERED' && body.status !== 'CANCELLED') {
        return NextResponse.json({ error: 'Vous ne pouvez que marquer la commande comme livrée ou annulée' }, { status: 403 })
      }
    } else if (user.role === 'GESTIONNAIRE_BOUTIQUE') {
      // Le gestionnaire de boutique ne peut modifier que les commandes de sa boutique
      if (user.boutiqueId && order.boutiqueId?.toString() !== user.boutiqueId) {
        return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
      }
    } else if (user.role !== 'ADMIN' && user.role !== 'GESTIONNAIRE_STOCK') {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    // Préparer les données de mise à jour
    const updateData: any = {
      updatedAt: new Date()
    }

    // Mettre à jour le statut si fourni
    if (body.status) {
      updateData.status = body.status

      // Mettre à jour les dates selon le statut
      const now = new Date()
      
      if (body.status === 'CONFIRMED') {
        updateData.confirmedAt = body.confirmedAt ? new Date(body.confirmedAt) : now
      } else if (body.status === 'PREPARING') {
        updateData.preparingAt = body.preparingAt ? new Date(body.preparingAt) : now
      } else if (body.status === 'READY') {
        updateData.readyAt = body.readyAt ? new Date(body.readyAt) : now
      } else if (body.status === 'PICKED_UP') {
        updateData.pickedUpAt = body.pickedUpAt ? new Date(body.pickedUpAt) : now
      } else if (body.status === 'IN_TRANSIT') {
        // IN_TRANSIT est automatique quand PICKED_UP
      } else if (body.status === 'DELIVERED') {
        updateData.deliveredAt = body.deliveredAt ? new Date(body.deliveredAt) : now
        
        // Si c'est le livreur qui marque comme livré, mettre à jour son solde
        if (user.role === 'LIVREUR' && order.assignedToId) {
          const orderAssignedToIdStr = order.assignedToId.toString()
          const isOwner = orderAssignedToIdStr === user.id || orderAssignedToIdStr === user._id?.toString()
          
          if (isOwner) {
            const deliveryPerson = await mongoClient.users.findOne({ _id: order.assignedToId })
            if (deliveryPerson) {
              const newBalance = (deliveryPerson.currentBalance || 0) + order.totalAmount
              await mongoClient.users.updateOne(
                { _id: order.assignedToId },
                { $set: { currentBalance: newBalance, updatedAt: new Date() } }
              )
              console.log(`💰 Solde mis à jour pour ${deliveryPerson.firstName} ${deliveryPerson.lastName}: ${newBalance} FCFA`)
            }
          }
        }
      } else if (body.status === 'PAID') {
        updateData.paidAt = body.paidAt ? new Date(body.paidAt) : now
        updateData.paymentMethod = body.paymentMethod || 'CASH'
      } else if (body.status === 'CLOSED') {
        updateData.closedAt = body.closedAt ? new Date(body.closedAt) : now
      } else if (body.status === 'CANCELLED') {
        updateData.cancelledAt = body.cancelledAt ? new Date(body.cancelledAt) : now
        updateData.cancellationReason = body.cancellationReason || 'Annulée par le livreur'
      }
    }

    // Mettre à jour les autres champs si fournis
    if (body.notes !== undefined) updateData.notes = body.notes
    if (body.deliveryAddress !== undefined) updateData.deliveryAddress = body.deliveryAddress
    if (body.deliveryNotes !== undefined) updateData.deliveryNotes = body.deliveryNotes
    if (body.paymentMethod !== undefined) updateData.paymentMethod = body.paymentMethod

    // Mettre à jour la commande
    await mongoClient.orders.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    )

    // Créer une entrée dans l'historique
    const historyData = {
      _id: new ObjectId(),
      orderId: new ObjectId(id),
      status: updateData.status || order.status,
      notes: body.status ? `Statut changé à ${body.status}${body.cancellationReason ? ` - ${body.cancellationReason}` : ''}` : 'Commande modifiée',
      changedBy: user.id,
      createdAt: new Date(),
      updatedAt: new Date()
    }

    await mongoClient.orderStatusHistories.insertOne(historyData)

    console.log(`✅ Commande ${order.orderNumber} mise à jour: ${body.status || 'modifiée'}`)

    return NextResponse.json({
      message: 'Commande mise à jour avec succès',
      orderId: id,
      status: updateData.status || order.status
    })
  } catch (error: any) {
    console.error('Erreur lors de la mise à jour de la commande:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour de la commande' },
      { status: 500 }
    )
  }
}
