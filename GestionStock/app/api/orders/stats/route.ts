import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { OrderStatus } from '@/lib/models';

export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || 'today' // today, week, month, year
    const boutiqueId = searchParams.get('boutiqueId')

    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE') {
      // Les gestionnaires de boutique ne voient que les stats de leur boutique
      if (!user.boutiqueId) {
        return NextResponse.json({ error: 'Aucune boutique associée' }, { status: 400 })
      }
      // Utiliser la boutique de l'utilisateur si aucune boutique spécifiée
      if (!boutiqueId) {
        boutiqueId = user.boutiqueId
      } else if (boutiqueId !== user.boutiqueId) {
        return NextResponse.json({ error: 'Accès non autorisé à cette boutique' }, { status: 403 })
      }
    }

    // Calculer les dates selon la période
    const now = new Date()
    let startDate: Date

    switch (period) {
      case 'today':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        break
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        break
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1)
        break
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1)
        break
      default:
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    }

    // Construire les conditions de filtrage
    const filter: any = {
      createdAt: {
        $gte: startDate
      }
    }

    if (boutiqueId) {
      filter.boutiqueId = new ObjectId(boutiqueId)
    }

    // Statistiques générales
    const [
      totalOrders,
      pendingOrders,
      confirmedOrders,
      preparingOrders,
      readyOrders,
      deliveredOrders,
      cancelledOrders
    ] = await Promise.all([
      // Total des commandes
      mongoClient.orders.countDocuments(filter),
      
      // Commandes en attente
      mongoClient.orders.countDocuments({ ...filter, status: OrderStatus.REQUESTED }),
      
      // Commandes confirmées
      mongoClient.orders.countDocuments({ ...filter, status: OrderStatus.CONFIRMED }),
      
      // Commandes en préparation
      mongoClient.orders.countDocuments({ ...filter, status: OrderStatus.PREPARING }),
      
      // Commandes prêtes
      mongoClient.orders.countDocuments({ ...filter, status: OrderStatus.READY }),
      
      // Commandes livrées
      mongoClient.orders.countDocuments({ ...filter, status: OrderStatus.DELIVERED }),
      
      // Commandes annulées
      mongoClient.orders.countDocuments({ ...filter, status: OrderStatus.CANCELLED })
    ])

    // Chiffre d'affaires total
    const revenueFilter = {
      ...filter,
      status: { $in: [OrderStatus.DELIVERED, OrderStatus.PAID, OrderStatus.CLOSED] }
    }

    const revenueOrders = await mongoClient.orders.find(revenueFilter, {
      projection: { totalAmount: 1 }
    }).toArray()

    const totalRevenue = revenueOrders.reduce((sum, order) => sum + (order.totalAmount || 0), 0)

    // Temps de livraison moyen
    const deliveredOrdersWithTimes = await mongoClient.orders.find({
      ...filter,
      status: OrderStatus.DELIVERED,
      pickedUpAt: { $ne: null },
      deliveredAt: { $ne: null }
    }, {
      projection: {
        pickedUpAt: 1,
        deliveredAt: 1
      }
    }).toArray()

    const averageDeliveryTimeMinutes = deliveredOrdersWithTimes.length > 0
      ? deliveredOrdersWithTimes.reduce((sum, order) => {
          const deliveryTime = order.deliveredAt!.getTime() - order.pickedUpAt!.getTime()
          return sum + (deliveryTime / (1000 * 60)) // Convertir en minutes
        }, 0) / deliveredOrdersWithTimes.length
      : 0

    // Répartition par statut
    const ordersByStatus = await mongoClient.orders.aggregate([
      { $match: filter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]).toArray()

    // Top clients
    const topClients = await mongoClient.orders.aggregate([
      { $match: filter },
      { $group: { 
        _id: '$clientId', 
        orderCount: { $sum: 1 },
        totalAmount: { $sum: '$totalAmount' }
      }},
      { $sort: { orderCount: -1 } },
      { $limit: 5 }
    ]).toArray()

    // Enrichir les top clients avec les informations des clients
    const enrichedTopClients = await Promise.all(
      topClients.map(async (client) => {
        const clientInfo = await mongoClient.clients.findOne({ _id: client._id })
        return {
          _id: client._id.toString(),
          firstName: clientInfo?.firstName || 'Client',
          lastName: clientInfo?.lastName || 'Supprimé',
          phone: clientInfo?.phone || '',
          orderCount: client.orderCount,
          totalAmount: client.totalAmount
        }
      })
    )

    // Produits les plus commandés
    const topProducts = await mongoClient.orderItems.aggregate([
      { $lookup: { from: 'orders', localField: 'orderId', foreignField: '_id', as: 'order' } },
      { $unwind: '$order' },
      { $match: { 'order.createdAt': { $gte: startDate } } },
      { $group: { 
        _id: '$warehouseProductId', 
        totalQuantity: { $sum: '$quantity' }
      }},
      { $sort: { totalQuantity: -1 } },
      { $limit: 5 }
    ]).toArray()

    // Enrichir les top produits avec les informations des produits
    const enrichedTopProducts = await Promise.all(
      topProducts.map(async (product) => {
        const productInfo = await mongoClient.warehouseProducts.findOne({ _id: product._id })
        return {
          _id: product._id.toString(),
          name: productInfo?.name || 'Produit supprimé',
          unit: productInfo?.unit || '',
          totalQuantity: product.totalQuantity
        }
      })
    )

    const stats = {
      period,
      startDate,
      endDate: now,
      overview: {
        totalOrders,
        pendingOrders,
        confirmedOrders,
        preparingOrders,
        readyOrders,
        deliveredOrders,
        cancelledOrders,
        totalRevenue,
        averageDeliveryTimeMinutes: Math.round(averageDeliveryTimeMinutes)
      },
      ordersByStatus: ordersByStatus.map(item => ({
        status: item._id,
        count: item.count
      })),
      topClients: enrichedTopClients,
      topProducts: enrichedTopProducts
    }

    return NextResponse.json(stats)
  } catch (error: any) {
    console.error('Erreur lors de la récupération des statistiques:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des statistiques' },
      { status: 500 }
    )
  }
}