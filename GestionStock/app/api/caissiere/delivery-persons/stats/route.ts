import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'
import { ObjectId } from 'mongodb'
import { calculateCommissionsForOrders } from '@/lib/commission'
import { buildOrganizationFilter } from '@/lib/tenant'

// GET /api/caissiere/delivery-persons/stats - Statistiques des ventes par livreur
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    // Vérifier que c'est une caissière ou admin
    if (user.role !== 'CAISSIERE_BOUTIQUE' && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    // Vérifier que la caissière a une boutique associée
    if (user.role === 'CAISSIERE_BOUTIQUE' && !user.boutiqueId) {
      return NextResponse.json({ 
        error: 'Votre compte n\'est pas associé à une boutique. Veuillez contacter un administrateur.' 
      }, { status: 400 })
    }

    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0]
    const deliveryPersonId = searchParams.get('deliveryPersonId')

    // Date du jour
    const startDate = new Date(date)
    startDate.setHours(0, 0, 0, 0)
    const endDate = new Date(date)
    endDate.setHours(23, 59, 59, 999)

    // Construire le filtre de base - Filtrer par createdAt OU deliveredAt OU paidAt
    // Pour capturer toutes les transactions du jour (même si créées avant)
    const baseFilter: any = {
      ...buildOrganizationFilter(user),
      assignedToId: { $ne: null },
      $or: [
        { createdAt: { $gte: startDate, $lte: endDate } },
        { deliveredAt: { $gte: startDate, $lte: endDate } },
        { paidAt: { $gte: startDate, $lte: endDate } }
      ]
    }

    // Si caissière de boutique, filtrer par boutique de la commande
    // On ne filtre plus par boutiqueId du livreur car les données peuvent être incohérentes
    if (user.role === 'CAISSIERE_BOUTIQUE' && user.boutiqueId) {
      const boutiqueIdObjectId = new ObjectId(user.boutiqueId)
      baseFilter.boutiqueId = boutiqueIdObjectId
    }

    // Si un livreur spécifique est demandé
    if (deliveryPersonId) {
      baseFilter.assignedToId = new ObjectId(deliveryPersonId)
    }

    // Récupérer toutes les commandes - LOGIQUE ORIGINALE SIMPLE
    const orders = await mongoClient.orders.find(baseFilter).toArray()

    // Grouper par livreur
    const statsByDeliveryPerson = new Map()
    
    // Grouper par livreur - LOGIQUE ORIGINALE SIMPLE
    for (const order of orders) {
      // Vérifier que la commande a un livreur assigné
      if (!order.assignedToId) {
        continue
      }

      const deliveryPersonIdStr = order.assignedToId.toString()
      
      if (!statsByDeliveryPerson.has(deliveryPersonIdStr)) {
        // Récupérer les infos du livreur
        let deliveryPerson = null
        try {
          const deliveryPersonFilter = buildOrganizationFilter(user, { _id: order.assignedToId })
          deliveryPerson = await mongoClient.users.findOne(deliveryPersonFilter)
          
          if (!deliveryPerson) {
            continue
          }
        } catch (err) {
          continue
        }
        
        if (deliveryPerson) {
          statsByDeliveryPerson.set(deliveryPersonIdStr, {
            deliveryPerson: {
              _id: deliveryPerson._id.toString(),
              firstName: deliveryPerson.firstName,
              lastName: deliveryPerson.lastName,
              phone: deliveryPerson.phone,
              currentBalance: deliveryPerson.currentBalance || 0
            },
            totalOrders: 0,
            completedOrders: 0,
            pendingOrders: 0,
            cancelledOrders: 0,
            totalAmount: 0,
            paidAmount: 0,
            unpaidAmount: 0,
            orders: []
          })
        } else {
          continue // Ignorer si on n'a pas pu récupérer le livreur
        }
      }

      const stats = statsByDeliveryPerson.get(deliveryPersonIdStr)
      if (!stats) {
        continue
      }
      
      stats.totalOrders++
      stats.totalAmount += order.totalAmount || 0

      // Compter par statut
      if (order.status === 'DELIVERED' || order.status === 'PAID' || order.status === 'CLOSED') {
        // DELIVERED, PAID et CLOSED sont considérées comme complétées
        stats.completedOrders++
      } else if (order.status === 'CANCELLED') {
        stats.cancelledOrders++
      } else {
        // Toutes les autres sont en cours (REQUESTED, CONFIRMED, PREPARING, READY, PICKED_UP, IN_TRANSIT)
        stats.pendingOrders++
      }

      // Compter les paiements
      // Une commande est payée si :
      // 1. Elle a un paidAt défini
      // 2. Son statut est PAID ou CLOSED
      // 3. Elle est DELIVERED et a un paidAt (même si le statut n'est pas encore PAID)
      const isPaid = order.paidAt || order.status === 'PAID' || order.status === 'CLOSED' || 
                     (order.status === 'DELIVERED' && order.paidAt)
      
      if (isPaid) {
        stats.paidAmount += order.totalAmount || 0
      } else if (order.status !== 'CANCELLED') {
        // Les autres (non annulées) sont impayées
        stats.unpaidAmount += order.totalAmount || 0
      }

      stats.orders.push({
        _id: order._id.toString(),
        orderNumber: order.orderNumber,
        status: order.status,
        totalAmount: order.totalAmount,
        paidAt: order.paidAt,
        deliveredAt: order.deliveredAt,
        createdAt: order.createdAt,
        clientId: order.clientId ? (typeof order.clientId === 'string' ? order.clientId : order.clientId.toString()) : undefined
      })
    }

    // Récupérer TOUTES les clôtures pour exclure les commandes déjà clôturées (peu importe la date)
    // Car une commande clôturée hier ne doit pas apparaître dans les stats d'aujourd'hui
    const allClosures = await mongoClient.dailyClosures.find({}).toArray()
    
    // Créer un Set des IDs de commandes déjà clôturées
    const closedOrderIds = new Set<string>()
    for (const closure of allClosures) {
      if (closure.orders && Array.isArray(closure.orders)) {
        for (const orderId of closure.orders) {
          closedOrderIds.add(orderId.toString())
        }
      }
    }

    // Enrichir avec le statut de clôture pour chaque livreur
    const statsArrayWithClosure = await Promise.all(
      Array.from(statsByDeliveryPerson.values())
        .filter(stats => stats.deliveryPerson && stats.deliveryPerson._id)
        .map(async (stats) => {
          let closure = null
          try {
            // Vérifier si la journée est clôturée pour ce livreur
            closure = await mongoClient.dailyClosures.findOne({
              deliveryPersonId: new ObjectId(stats.deliveryPerson._id),
              date: { $gte: startOfDay, $lte: endOfDay }
            })
          } catch (err) {
            console.error(`❌ Erreur lors de la récupération de la clôture pour ${stats.deliveryPerson._id}:`, err)
          }

          // Filtrer les commandes pour exclure celles déjà clôturées
          const ordersNotClosed = stats.orders.filter(o => !closedOrderIds.has(o._id))
          
          // Recalculer les montants en excluant les commandes déjà clôturées
          let recalculatedPaidAmount = 0
          let recalculatedUnpaidAmount = 0
          let recalculatedTotalAmount = 0
          
          for (const order of ordersNotClosed) {
            recalculatedTotalAmount += order.totalAmount || 0
            
            const isPaid = order.paidAt || order.status === 'PAID' || order.status === 'CLOSED' || 
                          (order.status === 'DELIVERED' && order.paidAt)
            
            if (isPaid) {
              recalculatedPaidAmount += order.totalAmount || 0
            } else if (order.status !== 'CANCELLED') {
              recalculatedUnpaidAmount += order.totalAmount || 0
            }
          }

          // Calculer les commissions pour les commandes livrées non clôturées
          const deliveredOrders = ordersNotClosed.filter(o => 
            o.status === 'DELIVERED' || o.status === 'PAID' || o.status === 'CLOSED'
          )
          const commissionCalculation = calculateCommissionsForOrders(
            deliveredOrders.map(o => ({ 
              totalAmount: o.totalAmount || 0,
              clientId: o.clientId,
              _id: o._id
            }))
          )

          return {
            ...stats,
            totalAmount: recalculatedTotalAmount,
            paidAmount: recalculatedPaidAmount,
            unpaidAmount: recalculatedUnpaidAmount,
            totalOrders: ordersNotClosed.length,
            completedOrders: ordersNotClosed.filter(o => 
              o.status === 'DELIVERED' || o.status === 'PAID' || o.status === 'CLOSED'
            ).length,
            pendingOrders: ordersNotClosed.filter(o => 
              o.status !== 'DELIVERED' && o.status !== 'PAID' && o.status !== 'CLOSED' && o.status !== 'CANCELLED'
            ).length,
            cancelledOrders: ordersNotClosed.filter(o => o.status === 'CANCELLED').length,
            isClosed: !!closure,
            totalCommission: commissionCalculation.totalCommission,
            closure: closure ? {
              closedAt: closure.closedAt,
              cashCollected: closure.cashCollected,
              difference: closure.difference,
              balanceEncaisse: closure.balanceEncaisse || 0,
              balanceRemaining: closure.balanceRemaining || 0,
              totalCommission: closure.totalCommission || commissionCalculation.totalCommission
            } : null
          }
        })
    )

    // Calculer les totaux globaux
    const globalStats = {
      totalDeliveryPersons: statsArrayWithClosure.length,
      totalOrders: statsArrayWithClosure.reduce((sum, s) => sum + s.totalOrders, 0),
      completedOrders: statsArrayWithClosure.reduce((sum, s) => sum + s.completedOrders, 0),
      pendingOrders: statsArrayWithClosure.reduce((sum, s) => sum + s.pendingOrders, 0),
      cancelledOrders: statsArrayWithClosure.reduce((sum, s) => sum + s.cancelledOrders, 0),
      totalAmount: statsArrayWithClosure.reduce((sum, s) => sum + s.totalAmount, 0),
      paidAmount: statsArrayWithClosure.reduce((sum, s) => sum + s.paidAmount, 0),
      unpaidAmount: statsArrayWithClosure.reduce((sum, s) => sum + s.unpaidAmount, 0),
      closedDeliveryPersons: statsArrayWithClosure.filter(s => s.isClosed).length
    }

    // Calculer les stats du jour (commandes livrées du jour, montant encaissé du jour)
    const startOfDay = new Date(date)
    startOfDay.setHours(0, 0, 0, 0)
    const endOfDay = new Date(date)
    endOfDay.setHours(23, 59, 59, 999)
    
    // Filtrer les clôtures par la caissière qui les a effectuées
    const dayClosuresQuery: any = {
      date: { $gte: startOfDay, $lte: endOfDay },
      closedBy: new ObjectId(user.id) // Seulement les clôtures effectuées par cette caissière
    }
    
    const dayClosures = await mongoClient.dailyClosures.find(dayClosuresQuery).toArray()

    // Filtrer les clôtures par boutique si nécessaire
    let filteredDayClosures = dayClosures
    if (user.role === 'CAISSIERE_BOUTIQUE' && user.boutiqueId) {
      const boutiqueIdObjectId = new ObjectId(user.boutiqueId)
      filteredDayClosures = await Promise.all(
        dayClosures.map(async (closure) => {
          // Vérifier si au moins une commande de la clôture appartient à la boutique
          if (closure.orders && closure.orders.length > 0) {
            const orderInBoutique = await mongoClient.orders.findOne({
              _id: { $in: closure.orders },
              boutiqueId: boutiqueIdObjectId
            })
            return orderInBoutique ? closure : null
          }
          return null
        })
      )
      filteredDayClosures = filteredDayClosures.filter(c => c !== null)
    }

    // Calculer les commandes livrées du jour directement depuis les commandes
    // (pas seulement celles qui ont été clôturées)
    const dayOrdersFilter: any = {
      status: { $in: ['DELIVERED', 'PAID', 'CLOSED'] },
      deliveredAt: { $gte: startOfDay, $lte: endOfDay }
    }
    if (user.role === 'CAISSIERE_BOUTIQUE' && user.boutiqueId) {
      dayOrdersFilter.boutiqueId = new ObjectId(user.boutiqueId)
    }
    const dayDeliveredOrders = await mongoClient.orders.find(dayOrdersFilter).toArray()
    
    const dayStats = {
      completedOrders: dayDeliveredOrders.length, // Nombre de commandes livrées du jour
      cashCollected: filteredDayClosures.reduce((sum, c) => sum + (c.cashCollected || 0), 0)
    }

    // Calculer les stats du mois (montant encaissé du mois)
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0)
    
    // Filtrer les clôtures du mois par la caissière qui les a effectuées
    const monthClosuresQuery: any = {
      date: { $gte: startOfMonth, $lt: endOfMonth },
      closedBy: new ObjectId(user.id) // Seulement les clôtures effectuées par cette caissière
    }
    
    const monthClosures = await mongoClient.dailyClosures.find(monthClosuresQuery).toArray()

    // Filtrer les clôtures par boutique si nécessaire
    let filteredMonthClosures = monthClosures
    if (user.role === 'CAISSIERE_BOUTIQUE' && user.boutiqueId) {
      const boutiqueIdObjectId = new ObjectId(user.boutiqueId)
      filteredMonthClosures = await Promise.all(
        monthClosures.map(async (closure) => {
          if (closure.orders && closure.orders.length > 0) {
            const orderInBoutique = await mongoClient.orders.findOne({
              _id: { $in: closure.orders },
              boutiqueId: boutiqueIdObjectId
            })
            return orderInBoutique ? closure : null
          }
          return null
        })
      )
      filteredMonthClosures = filteredMonthClosures.filter(c => c !== null)
    }

    const monthStats = {
      cashCollected: filteredMonthClosures.reduce((sum, c) => sum + (c.cashCollected || 0), 0)
    }

    console.log(`✅ Stats calculées: ${statsArrayWithClosure.length} livreurs`)
    
    const response = {
      date,
      globalStats,
      deliveryPersonsStats: statsArrayWithClosure,
      dayStats, // Stats du jour (commandes livrées, montant encaissé)
      monthStats // Stats du mois (montant encaissé)
    }
    
    console.log('📤 Envoi de la réponse')
    return NextResponse.json(response)
  } catch (error: any) {
    console.error('❌ ERREUR lors de la récupération des statistiques:')
    console.error('Message:', error.message)
    console.error('Stack:', error.stack)
    console.error('Type:', typeof error)
    console.error('Error object:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    const errorResponse = {
      error: 'Erreur lors de la récupération des statistiques',
      details: error.message || 'Erreur inconnue',
      type: error.name || 'UnknownError'
    }
    
    console.error('📤 Envoi de la réponse d\'erreur:', errorResponse)
    return NextResponse.json(errorResponse, { status: 500 })
  }
}

