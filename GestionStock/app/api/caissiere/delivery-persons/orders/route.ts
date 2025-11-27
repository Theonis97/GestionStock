import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'
import { ObjectId } from 'mongodb'

// GET /api/caissiere/delivery-persons/orders - Récupérer les commandes des livreurs
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    // Vérifier que c'est une caissière
    if (user.role !== 'CAISSIERE' && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const deliveryPersonId = searchParams.get('deliveryPersonId')
    const date = searchParams.get('date') // Format: YYYY-MM-DD
    const status = searchParams.get('status')

    // Construire le filtre
    const filter: any = {}

    // Si c'est une caissière de boutique, filtrer par boutique
    if (user.role === 'CAISSIERE' && user.boutiqueId) {
      filter.boutiqueId = new ObjectId(user.boutiqueId)
    }

    // Filtrer par livreur si spécifié
    if (deliveryPersonId) {
      filter.assignedToId = new ObjectId(deliveryPersonId)
    } else {
      // Sinon, ne prendre que les commandes assignées
      filter.assignedToId = { $ne: null }
    }

    // Filtrer par date si spécifiée
    if (date) {
      const startDate = new Date(date)
      startDate.setHours(0, 0, 0, 0)
      const endDate = new Date(date)
      endDate.setHours(23, 59, 59, 999)
      
      filter.createdAt = {
        $gte: startDate,
        $lte: endDate
      }
    }

    // Filtrer par statut si spécifié
    if (status) {
      filter.status = status
    }

    // Récupérer les commandes
    const orders = await mongoClient.orders
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray()

    // Enrichir les données
    const enrichedOrders = await Promise.all(
      orders.map(async (order) => {
        const [client, boutique, deliveryPerson, items] = await Promise.all([
          mongoClient.clients.findOne({ _id: order.clientId }),
          order.boutiqueId ? mongoClient.boutiques.findOne({ _id: order.boutiqueId }) : null,
          order.assignedToId ? mongoClient.users.findOne({ _id: order.assignedToId }) : null,
          mongoClient.orderItems.find({ orderId: order._id }).toArray()
        ])

        // Enrichir les items
        const enrichedItems = await Promise.all(
          items.map(async (item) => {
            const product = await mongoClient.warehouseProducts.findOne({ _id: item.warehouseProductId })
            return {
              ...item,
              _id: item._id.toString(),
              warehouseProduct: product ? {
                _id: product._id.toString(),
                name: product.name,
                unit: product.unit,
                imageUrl: product.imageUrl
              } : null
            }
          })
        )

        return {
          ...order,
          _id: order._id.toString(),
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
          deliveryPerson: deliveryPerson ? {
            _id: deliveryPerson._id.toString(),
            firstName: deliveryPerson.firstName,
            lastName: deliveryPerson.lastName,
            phone: deliveryPerson.phone
          } : null,
          items: enrichedItems
        }
      })
    )

    return NextResponse.json({ orders: enrichedOrders })
  } catch (error: any) {
    console.error('Erreur lors de la récupération des commandes:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des commandes' },
      { status: 500 }
    )
  }
}

