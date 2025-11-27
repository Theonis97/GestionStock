import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { getAuthenticatedUser } from '@/lib/auth'
import { buildOrganizationFilter } from '@/lib/tenant'
import { OrderStatus } from '@/lib/models'

type MetricsResponse = {
  totalUsers: number
  totalAdmins: number
  totalBoutiques: number
  totalDeliveryPersons: number
  totalOrders: number
  deliveredOrders: number
  monthlyOrders: number
  monthlyEvolution: number | null
  averageBoutiquesPerClient: number
}

export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    
    // Essayer de récupérer l'utilisateur, mais ne pas échouer si non connecté
    let user = null
    try {
      user = await getAuthenticatedUser(request)
    } catch {
      // Utilisateur non connecté, c'est OK pour une route publique
      user = null
    }

    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const previousMonthEnd = new Date(now.getFullYear(), now.getMonth(), 1)
    const deliveredStatuses = [OrderStatus.DELIVERED, OrderStatus.PAID, OrderStatus.CLOSED]

    // Si utilisateur connecté, filtrer par organisation, sinon métriques globales
    const organizationFilter = user && user.organizationId ? buildOrganizationFilter(user) : {}
    const ordersFilter = user && user.organizationId ? buildOrganizationFilter(user) : {}

    const [
      totalUsers,
      totalAdmins,
      totalBoutiques,
      totalDeliveryPersons,
      totalOrders,
      deliveredOrders,
      monthlyOrdersData,
      previousMonthlyOrdersData,
      averageBoutiquesPerClientData
    ] = await Promise.all([
      mongoClient.users.countDocuments(organizationFilter),
      mongoClient.users.countDocuments({ ...organizationFilter, role: 'ADMIN' }),
      mongoClient.boutiques.countDocuments(organizationFilter),
      mongoClient.users.countDocuments({ ...organizationFilter, role: 'LIVREUR', isActive: true }),
      mongoClient.orders.countDocuments(ordersFilter),
      mongoClient.orders.countDocuments({ ...ordersFilter, status: { $in: deliveredStatuses } }),
      mongoClient.orders
          .aggregate([
            {
              $match: {
                ...ordersFilter,
                createdAt: { $gte: startOfMonth }
              }
            },
            { $group: { _id: null, count: { $sum: 1 } } }
          ])
          .toArray(),
        mongoClient.orders
          .aggregate([
            {
              $match: {
                ...ordersFilter,
                createdAt: { $gte: previousMonthStart, $lt: previousMonthEnd }
              }
            },
            { $group: { _id: null, count: { $sum: 1 } } }
          ])
          .toArray(),
        mongoClient.boutiques
          .aggregate([
            { $match: organizationFilter },
            {
              $lookup: {
                from: 'users',
                localField: '_id',
                foreignField: 'boutiqueId',
                as: 'owners'
              }
            },
            { $unwind: { path: '$owners', preserveNullAndEmptyArrays: true } },
            {
              $group: {
                _id: '$owners._id',
                boutiques: { $addToSet: '$_id' }
              }
            },
            {
              $group: {
                _id: null,
                totalOwners: { $sum: 1 },
                totalBoutiques: { $sum: { $size: '$boutiques' } }
              }
            }
          ])
          .toArray()
      ])

    const monthlyOrders = monthlyOrdersData[0]?.count || 0
    const previousMonthlyOrders = previousMonthlyOrdersData[0]?.count || 0
    const monthlyEvolution =
      previousMonthlyOrders > 0
        ? Number((((monthlyOrders - previousMonthlyOrders) / previousMonthlyOrders) * 100).toFixed(1))
        : null
    const boutiquesPerClient =
      averageBoutiquesPerClientData[0]?.totalOwners && averageBoutiquesPerClientData[0]?.totalOwners > 0
        ? Number((averageBoutiquesPerClientData[0].totalBoutiques / averageBoutiquesPerClientData[0].totalOwners).toFixed(1))
        : 0

    const payload: MetricsResponse = {
      totalUsers,
      totalBoutiques,
      totalAdmins,
      totalDeliveryPersons,
      totalOrders,
      deliveredOrders,
      monthlyOrders,
      monthlyEvolution,
      averageBoutiquesPerClient: boutiquesPerClient
    }

    console.log('📊 Métriques publiques calculées:', payload)
    return NextResponse.json(payload)
  } catch (error) {
    console.error('❌ Erreur récupération métriques publiques:', error)
    const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue'
    console.error('Détails:', errorMessage, error)
    return NextResponse.json({ 
      error: 'Impossible de récupérer les métriques',
      details: errorMessage 
    }, { status: 500 })
  }
}

