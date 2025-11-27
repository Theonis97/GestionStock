import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'
import { ObjectId } from 'mongodb'
import { OrderStatus } from '@/lib/models'
import { calculateCommissionsForOrders } from '@/lib/commission'
import { buildOrganizationFilter } from '@/lib/tenant'

// GET /api/admin/revenue/delivery-persons - Recettes par livreur (jour, semaine, mois)
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    // Seuls les admins peuvent voir ces statistiques
    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || 'day' // day, week, month
    const deliveryPersonId = searchParams.get('deliveryPersonId') // Optionnel
    const boutiqueId = searchParams.get('boutiqueId') // Optionnel

    // Calculer les dates selon la période
    const now = new Date()
    let startDate: Date
    let endDate: Date = new Date()

    switch (period) {
      case 'day':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        break
      case 'week':
        startDate = new Date(now)
        startDate.setDate(startDate.getDate() - 7)
        break
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1)
        break
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    }

    // Construire le filtre de base - inclure TOUTES les commandes assignées
    // Pour avoir une vue complète des recettes par livreur
    const orderFilter: any = {
      ...buildOrganizationFilter(user),
      createdAt: { $gte: startDate, $lte: endDate },
      assignedToId: { $ne: null }
    }

    if (deliveryPersonId) {
      orderFilter.assignedToId = new ObjectId(deliveryPersonId)
    }

    if (boutiqueId) {
      orderFilter.boutiqueId = new ObjectId(boutiqueId)
    }

    // Récupérer toutes les commandes avec revenus
    const orders = await mongoClient.orders.find(orderFilter).toArray()

    // Grouper par livreur
    const revenueByDeliveryPerson = new Map()

    for (const order of orders) {
      const deliveryPersonIdStr = order.assignedToId?.toString()
      if (!deliveryPersonIdStr) continue

      if (!revenueByDeliveryPerson.has(deliveryPersonIdStr)) {
        revenueByDeliveryPerson.set(deliveryPersonIdStr, {
          deliveryPersonId: deliveryPersonIdStr,
          totalRevenue: 0,
          totalOrders: 0,
          paidOrders: 0,
          unpaidOrders: 0,
          deliveredOrders: 0,
          orders: []
        })
      }

      const stats = revenueByDeliveryPerson.get(deliveryPersonIdStr)
      
      // Calculer le revenu : seulement pour les commandes livrées/paid/closed
      if (order.status === OrderStatus.DELIVERED || 
          order.status === OrderStatus.PAID || 
          order.status === OrderStatus.CLOSED) {
        stats.totalRevenue += order.totalAmount || 0
      }
      
      stats.totalOrders++
      stats.orders.push(order)
      
      if (order.status === OrderStatus.DELIVERED || order.status === OrderStatus.CLOSED) {
        stats.deliveredOrders++
      }
      
      if (order.paidAt) {
        stats.paidOrders++
      } else if (order.status !== OrderStatus.CANCELLED) {
        // Seules les commandes non annulées peuvent être impayées
        stats.unpaidOrders++
      }
    }

    // Enrichir avec les informations des livreurs et boutiques
    const revenueData = await Promise.all(
      Array.from(revenueByDeliveryPerson.values()).map(async (stats) => {
        const deliveryPerson = await mongoClient.users.findOne({
          _id: new ObjectId(stats.deliveryPersonId),
          role: 'LIVREUR'
        })

        let boutique = null
        if (deliveryPerson?.boutiqueId) {
          const boutiqueFilter = buildOrganizationFilter(user, {
            _id: deliveryPerson.boutiqueId
          })
          boutique = await mongoClient.boutiques.findOne(boutiqueFilter)
        }

        // Calculer les commissions pour les commandes livrées
        const deliveredOrders = stats.orders.filter(o => 
          o.status === OrderStatus.DELIVERED || 
          o.status === OrderStatus.PAID || 
          o.status === OrderStatus.CLOSED
        )
        const commissionCalculation = calculateCommissionsForOrders(
          deliveredOrders.map(o => ({ 
            totalAmount: o.totalAmount || 0,
            clientId: o.clientId ? (typeof o.clientId === 'string' ? o.clientId : o.clientId.toString()) : undefined,
            _id: o._id
          }))
        )

        return {
          deliveryPerson: deliveryPerson ? {
            _id: deliveryPerson._id.toString(),
            firstName: deliveryPerson.firstName,
            lastName: deliveryPerson.lastName,
            phone: deliveryPerson.phone,
            currentBalance: deliveryPerson.currentBalance || 0
          } : null,
          boutique: boutique ? {
            _id: boutique._id.toString(),
            name: boutique.name,
            address: boutique.address
          } : null,
          totalRevenue: stats.totalRevenue,
          totalOrders: stats.totalOrders,
          deliveredOrders: stats.deliveredOrders,
          paidOrders: stats.paidOrders,
          unpaidOrders: stats.unpaidOrders,
          averageOrderValue: stats.totalOrders > 0 ? stats.totalRevenue / stats.totalOrders : 0,
          totalCommission: commissionCalculation.totalCommission
        }
      })
    )

    // Trier par revenu décroissant
    revenueData.sort((a, b) => b.totalRevenue - a.totalRevenue)

    // Calculer les totaux globaux
    const globalTotals = {
      totalDeliveryPersons: revenueData.length,
      totalRevenue: revenueData.reduce((sum, r) => sum + r.totalRevenue, 0),
      totalOrders: revenueData.reduce((sum, r) => sum + r.totalOrders, 0),
      totalDeliveredOrders: revenueData.reduce((sum, r) => sum + r.deliveredOrders, 0),
      totalPaidOrders: revenueData.reduce((sum, r) => sum + r.paidOrders, 0),
      totalUnpaidOrders: revenueData.reduce((sum, r) => sum + r.unpaidOrders, 0)
    }

    return NextResponse.json({
      period,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      globalTotals,
      deliveryPersons: revenueData
    })
  } catch (error: any) {
    console.error('❌ Erreur lors de la récupération des recettes par livreur:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des recettes', details: error.message },
      { status: 500 }
    )
  }
}

