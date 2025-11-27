import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'
import { ObjectId } from 'mongodb'
import { OrderStatus } from '@/lib/models'
import { calculateCommissionsForOrders } from '@/lib/commission'
import { buildOrganizationFilter } from '@/lib/tenant'

// GET /api/admin/revenue/boutiques - Recettes par boutique (jour, semaine, mois)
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
    const boutiqueId = searchParams.get('boutiqueId') // Optionnel, si fourni filtre sur une boutique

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

    // Construire le filtre de base - inclure TOUTES les commandes (pas seulement livrées/paid/closed)
    // Pour avoir une vue complète des recettes, on prend toutes les commandes
    const orderFilter: any = {
      ...buildOrganizationFilter(user),
      createdAt: { $gte: startDate, $lte: endDate }
    }

    if (boutiqueId) {
      orderFilter.boutiqueId = new ObjectId(boutiqueId)
    }

    // Récupérer toutes les commandes avec revenus
    const orders = await mongoClient.orders.find(orderFilter).toArray()

    // Grouper par boutique
    const revenueByBoutique = new Map()

    for (const order of orders) {
      const boutiqueIdStr = order.boutiqueId?.toString()
      if (!boutiqueIdStr) continue

      if (!revenueByBoutique.has(boutiqueIdStr)) {
        revenueByBoutique.set(boutiqueIdStr, {
          boutiqueId: boutiqueIdStr,
          totalRevenue: 0,
          totalOrders: 0,
          paidOrders: 0,
          unpaidOrders: 0
        })
      }

      const stats = revenueByBoutique.get(boutiqueIdStr)
      
      // Calculer le revenu : seulement pour les commandes livrées/paid/closed
      if (order.status === OrderStatus.DELIVERED || 
          order.status === OrderStatus.PAID || 
          order.status === OrderStatus.CLOSED) {
        stats.totalRevenue += order.totalAmount || 0
      }
      
      stats.totalOrders++
      
      if (order.paidAt) {
        stats.paidOrders++
      } else if (order.status !== OrderStatus.CANCELLED) {
        // Seules les commandes non annulées peuvent être impayées
        stats.unpaidOrders++
      }
    }

    // Enrichir avec les informations des boutiques et calculer les stats par livreur
    const revenueData = await Promise.all(
      Array.from(revenueByBoutique.values()).map(async (stats) => {
        const boutiqueFilter = buildOrganizationFilter(user, { _id: new ObjectId(stats.boutiqueId) })
        const boutique = await mongoClient.boutiques.findOne(boutiqueFilter)

        // Récupérer les livreurs de cette boutique
        const deliveryPersonsFilter = buildOrganizationFilter(user, {
          role: 'LIVREUR',
          boutiqueId: new ObjectId(stats.boutiqueId),
          isActive: { $ne: false }
        })
        const deliveryPersons = await mongoClient.users.find(deliveryPersonsFilter).toArray()

        // Calculer les stats par livreur pour cette boutique
        const deliveryPersonStats = await Promise.all(
          deliveryPersons.map(async (dp) => {
            const dpOrders = orders.filter(o => {
              if (!o.assignedToId || !o.boutiqueId) return false
              const assignedId = o.assignedToId.toString()
              const orderBoutiqueId = o.boutiqueId.toString()
              return assignedId === dp._id.toString() && orderBoutiqueId === stats.boutiqueId
            })

            const dpRevenue = dpOrders
              .filter(o => o.status === OrderStatus.DELIVERED || 
                          o.status === OrderStatus.PAID || 
                          o.status === OrderStatus.CLOSED)
              .reduce((sum, o) => sum + (o.totalAmount || 0), 0)

            const dpPaidOrders = dpOrders.filter(o => o.paidAt).length
            const dpUnpaidOrders = dpOrders.filter(o => !o.paidAt && o.status !== OrderStatus.CANCELLED).length
            const dpDeliveredOrders = dpOrders.filter(o => 
              o.status === OrderStatus.DELIVERED || 
              o.status === OrderStatus.CLOSED
            ).length

            // Calculer les commissions pour les commandes livrées
            const deliveredOrdersForCommission = dpOrders.filter(o => 
              o.status === OrderStatus.DELIVERED || 
              o.status === OrderStatus.PAID || 
              o.status === OrderStatus.CLOSED
            )
            const commissionCalculation = calculateCommissionsForOrders(
              deliveredOrdersForCommission.map(o => ({ 
                totalAmount: o.totalAmount || 0,
                clientId: o.clientId ? (typeof o.clientId === 'string' ? o.clientId : o.clientId.toString()) : undefined,
                _id: o._id
              }))
            )

            return {
              deliveryPerson: {
                _id: dp._id.toString(),
                firstName: dp.firstName,
                lastName: dp.lastName,
                phone: dp.phone || '',
                currentBalance: dp.currentBalance || 0
              },
              totalRevenue: dpRevenue,
              totalOrders: dpOrders.length,
              deliveredOrders: dpDeliveredOrders,
              paidOrders: dpPaidOrders,
              unpaidOrders: dpUnpaidOrders,
              averageOrderValue: dpOrders.length > 0 ? dpRevenue / dpOrders.length : 0,
              totalCommission: commissionCalculation.totalCommission
            }
          })
        )

        // Filtrer les livreurs qui ont au moins une commande
        const activeDeliveryPersons = deliveryPersonStats.filter(dp => dp.totalOrders > 0)

        return {
          boutique: boutique ? {
            _id: boutique._id.toString(),
            name: boutique.name,
            address: boutique.address,
            phone: boutique.phone
          } : null,
          totalRevenue: stats.totalRevenue,
          totalOrders: stats.totalOrders,
          paidOrders: stats.paidOrders,
          unpaidOrders: stats.unpaidOrders,
          averageOrderValue: stats.totalOrders > 0 ? stats.totalRevenue / stats.totalOrders : 0,
          deliveryPersons: activeDeliveryPersons.sort((a, b) => b.totalRevenue - a.totalRevenue),
          totalDeliveryPersons: activeDeliveryPersons.length
        }
      })
    )

    // Trier par revenu décroissant
    revenueData.sort((a, b) => b.totalRevenue - a.totalRevenue)

    // Calculer les totaux globaux
    const globalTotals = {
      totalBoutiques: revenueData.length,
      totalRevenue: revenueData.reduce((sum, r) => sum + r.totalRevenue, 0),
      totalOrders: revenueData.reduce((sum, r) => sum + r.totalOrders, 0),
      totalPaidOrders: revenueData.reduce((sum, r) => sum + r.paidOrders, 0),
      totalUnpaidOrders: revenueData.reduce((sum, r) => sum + r.unpaidOrders, 0)
    }

    return NextResponse.json({
      period,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      globalTotals,
      boutiques: revenueData
    })
  } catch (error: any) {
    console.error('❌ Erreur lors de la récupération des recettes par boutique:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des recettes', details: error.message },
      { status: 500 }
    )
  }
}

