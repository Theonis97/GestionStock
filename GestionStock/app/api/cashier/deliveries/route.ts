import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'
import { ObjectId } from 'mongodb'

// GET /api/cashier/deliveries - Récupérer les livraisons
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    // Vérifier que c'est une caissière de boutique
    if (user.role !== 'CAISSIERE_BOUTIQUE' && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0]

    // Date du jour
    const startDate = new Date(date)
    startDate.setHours(0, 0, 0, 0)
    const endDate = new Date(date)
    endDate.setHours(23, 59, 59, 999)

    // Si caissière de boutique, filtrer par boutique
    let boutiqueFilter: any = {}
    if (user.role === 'CAISSIERE_BOUTIQUE' && user.boutiqueId) {
      boutiqueFilter = { boutiqueId: new ObjectId(user.boutiqueId) }
    }

    // Récupérer les commandes livrées ou annulées du jour
    const orders = await mongoClient.orders.find({
      ...boutiqueFilter,
      status: { $in: ['DELIVERED', 'CANCELLED'] },
      $or: [
        { deliveredAt: { $gte: startDate, $lte: endDate } },
        { cancelledAt: { $gte: startDate, $lte: endDate } }
      ],
      assignedToId: { $ne: null }
    }).toArray()

    // Enrichir avec les infos des livreurs et clients
    const deliveries = await Promise.all(
      orders.map(async (order) => {
        const deliveryPerson = await mongoClient.users.findOne({ _id: order.assignedToId })
        const client = await mongoClient.clients.findOne({ _id: order.clientId })
        
        // Récupérer les détails des items
        const items = await Promise.all(
          (order.items || []).map(async (item: any) => {
            const warehouseProduct = await mongoClient.warehouseProducts.findOne({ _id: item.warehouseProductId })
            return {
              warehouseProduct: {
                name: warehouseProduct?.name || 'Produit inconnu'
              },
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: item.totalPrice
            }
          })
        )

        let validatedBy = null
        if (order.validatedBy) {
          const validator = await mongoClient.users.findOne({ _id: order.validatedBy })
          if (validator) {
            validatedBy = {
              firstName: validator.firstName,
              lastName: validator.lastName
            }
          }
        }

        return {
          _id: order._id.toString(),
          orderNumber: order.orderNumber,
          deliveryPerson: deliveryPerson ? {
            _id: deliveryPerson._id.toString(),
            firstName: deliveryPerson.firstName,
            lastName: deliveryPerson.lastName,
            phone: deliveryPerson.phone
          } : null,
          client: client ? {
            firstName: client.firstName,
            lastName: client.lastName,
            phone: client.phone,
            address: client.address
          } : null,
          totalAmount: order.totalAmount,
          status: order.status,
          deliveredAt: order.deliveredAt,
          cancelledAt: order.cancelledAt,
          cancellationReason: order.cancellationReason,
          validatedAt: order.validatedAt,
          validatedBy,
          items
        }
      })
    )

    // Filtrer les livraisons valides
    const validDeliveries = deliveries.filter(d => d.deliveryPerson && d.client)

    return NextResponse.json({
      date,
      deliveries: validDeliveries
    })
  } catch (error: any) {
    console.error('Erreur lors de la récupération des livraisons:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des livraisons' },
      { status: 500 }
    )
  }
}

