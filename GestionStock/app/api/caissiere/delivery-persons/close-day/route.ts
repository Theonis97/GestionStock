import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'
import { ObjectId } from 'mongodb'
import { calculateCommissionsForOrders } from '@/lib/commission'
import { buildOrganizationFilter, attachOrganization } from '@/lib/tenant'

// POST /api/caissiere/delivery-persons/close-day - Clôturer la journée d'un livreur et encaisser
export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    // Vérifier que c'est une caissière ou admin
    if (
      user.role !== 'CAISSIERE_BOUTIQUE' &&
      user.role !== 'GESTIONNAIRE_BOUTIQUE' &&
      user.role !== 'ADMIN'
    ) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    const body = await request.json()
    const { 
      deliveryPersonId, 
      date, 
      cashCollected, 
      notes 
    } = body

    if (!deliveryPersonId || !date) {
      return NextResponse.json(
        { error: 'ID du livreur et date sont obligatoires' },
        { status: 400 }
      )
    }

    // L'heure de clôture est maintenant libre pour permettre les tests
    // Plus de restriction horaire

    // Vérifier que le livreur existe et appartient à l'organisation
    const deliveryPersonFilter = buildOrganizationFilter(user, {
      _id: new ObjectId(deliveryPersonId),
      role: 'LIVREUR'
    })
    const deliveryPerson = await mongoClient.users.findOne(deliveryPersonFilter)

    if (!deliveryPerson) {
      return NextResponse.json(
        { error: 'Livreur non trouvé' },
        { status: 404 }
      )
    }

    // Si caissière de boutique, vérifier que le livreur a des commandes pour sa boutique
    // Au lieu de vérifier le boutiqueId du livreur (qui peut être incorrect)
    if (user.role === 'CAISSIERE_BOUTIQUE' && user.boutiqueId) {
      const boutiqueIdObjectId = typeof user.boutiqueId === 'string' ? new ObjectId(user.boutiqueId) : user.boutiqueId
      const orderInBoutique = await mongoClient.orders.findOne({
        assignedToId: new ObjectId(deliveryPersonId),
        boutiqueId: boutiqueIdObjectId
      })

      if (!orderInBoutique) {
        return NextResponse.json(
          { error: 'Ce livreur n\'a pas de commandes pour votre boutique' },
          { status: 403 }
        )
      }
    }

    // Date de clôture à l'heure actuelle (ou heure choisie par la caissière)
    const closureDate = new Date(date)
    // Utiliser l'heure actuelle pour la clôture (permet plus de flexibilité)
    const now = new Date()
    closureDate.setHours(now.getHours(), now.getMinutes(), 0, 0)

    // Récupérer toutes les commandes du livreur pour cette journée
    const startDate = new Date(date)
    startDate.setHours(0, 0, 0, 0)
    const endDate = new Date(date)
    endDate.setHours(23, 59, 59, 999)

    // Filtrer les commandes par boutique si caissière de boutique
    let ordersFilter: any = {
      ...buildOrganizationFilter(user),
      assignedToId: new ObjectId(deliveryPersonId),
      $or: [
        { createdAt: { $gte: startDate, $lte: endDate } },
        { deliveredAt: { $gte: startDate, $lte: endDate } },
        { paidAt: { $gte: startDate, $lte: endDate } }
      ]
    }

    // Si caissière de boutique, ne clôturer que les commandes de sa boutique
    if (user.role === 'CAISSIERE_BOUTIQUE' && user.boutiqueId) {
      const boutiqueIdObjectId = typeof user.boutiqueId === 'string' ? new ObjectId(user.boutiqueId) : user.boutiqueId
      ordersFilter.boutiqueId = boutiqueIdObjectId
    }

    // Récupérer les commandes créées, livrées ou payées ce jour
    // Pour capturer toutes les transactions du jour (même si créées avant)
    const allOrders = await mongoClient.orders.find(ordersFilter).toArray()

    // Exclure les commandes déjà clôturées dans une clôture précédente
    // Récupérer toutes les clôtures existantes pour ce livreur
    const closuresFilter = buildOrganizationFilter(user, {
      deliveryPersonId: new ObjectId(deliveryPersonId)
    })
    const existingClosures = await mongoClient.dailyClosures.find(closuresFilter).toArray()
    
    // Créer un Set des IDs de commandes déjà clôturées
    const closedOrderIds = new Set<string>()
    for (const closure of existingClosures) {
      if (closure.orders && Array.isArray(closure.orders)) {
        for (const orderId of closure.orders) {
          closedOrderIds.add(orderId.toString())
        }
      }
    }
    
    // Filtrer pour exclure les commandes déjà clôturées
    const orders = allOrders.filter(o => !closedOrderIds.has(o._id.toString()))

    // Vérifier qu'on peut encaisser - seules les commandes DELIVERED peuvent être encaissées
    const deliverableOrders = orders.filter(o => o.status === 'DELIVERED')
    if (deliverableOrders.length === 0 && orders.length > 0) {
      return NextResponse.json(
        { error: 'Aucune livraison effectuée. Vous ne pouvez encaisser que les commandes livrées (DELIVERED).' },
        { status: 400 }
      )
    }
    
    if (orders.length === 0) {
      return NextResponse.json(
        { error: 'Aucune nouvelle commande à encaisser. Toutes les commandes ont déjà été clôturées.' },
        { status: 400 }
      )
    }

    // Calculer les totaux
    const totalOrders = orders.length
    const completedOrders = orders.filter(o => 
      o.status === 'DELIVERED' || o.status === 'PAID' || o.status === 'CLOSED'
    ).length
    const totalAmount = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0)
    
    // Seules les commandes DELIVERED et payées sont comptées dans paidAmount
    const paidAmount = orders
      .filter(o => o.status === 'DELIVERED' && o.paidAt)
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0)
    
    // Ajouter aussi les commandes PAID et CLOSED (toujours considérées payées)
    const paidAmountExtra = orders
      .filter(o => (o.status === 'PAID' || o.status === 'CLOSED'))
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0)
    
    const totalPaidAmount = paidAmount + paidAmountExtra
    const unpaidAmount = totalAmount - totalPaidAmount

    // Calculer les commissions pour toutes les commandes DELIVERED
    const deliveredOrders = orders.filter(o => 
      o.status === 'DELIVERED' || o.status === 'PAID' || o.status === 'CLOSED'
    )
    const commissionCalculation = calculateCommissionsForOrders(
      deliveredOrders.map(o => ({ 
        totalAmount: o.totalAmount || 0,
        clientId: o.clientId || (o.client ? (typeof o.client === 'string' ? o.client : o.client.toString()) : undefined),
        _id: o._id
      }))
    )

    // Récupérer le solde actuel du livreur
    const currentBalance = deliveryPerson.currentBalance || 0

    // Le montant à encaisser est le solde actuel (total - commissions déjà gardées)
    // Mais pour la clôture, on encaisse le total des commandes livrées
    // Le livreur garde ses commissions, donc on encaisse : total - commissions
    const balanceEncaisse = commissionCalculation.totalToDeposit
    const totalCommission = commissionCalculation.totalCommission
    const balanceRemaining = 0 // Toujours 0 après encaissement

    // Créer l'enregistrement de clôture
    const closureData = attachOrganization(user, {
      _id: new ObjectId(),
      deliveryPersonId: new ObjectId(deliveryPersonId),
      date: closureDate,
      closedBy: new ObjectId(user.id),
      closedAt: new Date(),
      totalOrders,
      completedOrders,
      totalAmount,
      paidAmount: totalPaidAmount,
      unpaidAmount,
      cashCollected: cashCollected || 0,
      difference: (cashCollected || 0) - commissionCalculation.totalToDeposit,
      balanceEncaisse, // Montant à déposer en caisse (total - commissions)
      balanceRemaining, // 0 après encaissement
      totalCommission, // Total des commissions du livreur
      commissionDetails: commissionCalculation.commissions, // Détail par commande
      notes: notes || '',
      orders: orders.map(o => o._id),
      createdAt: new Date(),
      updatedAt: new Date()
    })

    // Vérifier si une clôture existe déjà pour ce jour
    const existingClosureFilter = buildOrganizationFilter(user, {
      deliveryPersonId: new ObjectId(deliveryPersonId),
      date: closureDate
    })
    const existingClosure = await mongoClient.dailyClosures.findOne(existingClosureFilter)

    if (existingClosure) {
      // Mettre à jour la clôture existante en ajoutant les nouvelles commandes
      const existingOrderIds = (existingClosure.orders || []).map((id: any) => id.toString())
      const newOrderIds = orders.map(o => o._id.toString()).filter(id => !existingOrderIds.includes(id))
      
      // Si aucune nouvelle commande, ne rien faire
      if (newOrderIds.length === 0) {
        return NextResponse.json(
          { error: 'Aucune nouvelle commande à ajouter à la clôture existante.' },
          { status: 400 }
        )
      }
      
      // Récupérer les nouvelles commandes pour recalculer les totaux
      const newOrders = orders.filter(o => newOrderIds.includes(o._id.toString()))
      const newTotalAmount = (existingClosure.totalAmount || 0) + totalAmount
      const newPaidAmount = (existingClosure.paidAmount || 0) + totalPaidAmount
      const newUnpaidAmount = (existingClosure.unpaidAmount || 0) + unpaidAmount
      const newTotalOrders = (existingClosure.totalOrders || 0) + totalOrders
      const newCompletedOrders = (existingClosure.completedOrders || 0) + completedOrders
      
      // Recalculer les commissions pour toutes les commandes (anciennes + nouvelles)
      const allDeliveredOrders = [
        ...(existingClosure.orders || []).map((id: any) => ({ _id: id, totalAmount: 0 })), // On récupérera les montants plus tard
        ...deliveredOrders
      ]
      // Pour simplifier, on recalcule avec les nouvelles commandes et on additionne
      const existingCommission = existingClosure.totalCommission || 0
      const newCommission = commissionCalculation.totalCommission
      const totalCommission = existingCommission + newCommission
      
      // Calculer le nouveau balanceEncaisse (total - commissions)
      const newBalanceEncaisse = newTotalAmount - totalCommission
      
      // Mettre à jour la clôture en ajoutant les nouvelles commandes
      const allOrderIds = [...existingOrderIds, ...newOrderIds].map(id => new ObjectId(id))
      
      await mongoClient.dailyClosures.updateOne(
        { _id: existingClosure._id },
        { 
          $set: {
            totalOrders: newTotalOrders,
            completedOrders: newCompletedOrders,
            totalAmount: newTotalAmount,
            paidAmount: newPaidAmount,
            unpaidAmount: newUnpaidAmount,
            cashCollected: (existingClosure.cashCollected || 0) + (cashCollected || 0),
            difference: ((existingClosure.cashCollected || 0) + (cashCollected || 0)) - newBalanceEncaisse,
            balanceEncaisse: newBalanceEncaisse,
            balanceRemaining: 0,
            totalCommission: totalCommission,
            commissionDetails: [
              ...(existingClosure.commissionDetails || []),
              ...commissionCalculation.commissions
            ],
            orders: allOrderIds,
            notes: notes || existingClosure.notes || '',
            updatedAt: new Date()
          }
        }
      )

      console.log(`✅ Clôture mise à jour pour ${deliveryPerson.firstName} ${deliveryPerson.lastName} (${newOrderIds.length} nouvelles commandes ajoutées)`)
    } else {
      // Créer une nouvelle clôture
      await mongoClient.dailyClosures.insertOne(closureData)
      console.log(`✅ Nouvelle clôture créée pour ${deliveryPerson.firstName} ${deliveryPerson.lastName}`)
    }

    // IMPORTANT: Marquer toutes les commandes DELIVERED mais impayées comme payées lors de la clôture
    // Seules les commandes DELIVERED peuvent être encaissées
    const unpaidDeliveredOrders = orders.filter(o => 
      o.status === 'DELIVERED' && 
      !o.paidAt && 
      o.status !== 'CANCELLED'
    )
    
    if (unpaidDeliveredOrders.length > 0) {
      const now = new Date()
      const updateResult = await mongoClient.orders.updateMany(
        {
          _id: { $in: unpaidDeliveredOrders.map(o => o._id) },
          assignedToId: new ObjectId(deliveryPersonId),
          createdAt: { $gte: startDate, $lte: endDate }
        },
        {
          $set: {
            status: 'PAID',
            paidAt: now,
            paymentMethod: 'CASH',
            validatedBy: new ObjectId(user.id), // Enregistrer qui a validé le paiement
            validatedAt: now,
            updatedAt: now
          }
        }
      )
      
      console.log(`✅ ${updateResult.modifiedCount} commande(s) DELIVERED impayée(s) marquée(s) comme payée(s) lors de la clôture`)
    }

    // IMPORTANT: Remettre le solde du livreur à ZÉRO
    await mongoClient.users.updateOne(
      { _id: new ObjectId(deliveryPersonId) },
      { 
        $set: { 
          currentBalance: 0,
          updatedAt: new Date()
        } 
      }
    )

    console.log(`💰 Solde de ${deliveryPerson.firstName} remis à zéro (${balanceEncaisse} FCFA encaissés)`)

    // Récupérer les infos de la caissière qui a fait la clôture
    const cashier = await mongoClient.users.findOne({ _id: new ObjectId(user.id) })

    return NextResponse.json({
      message: 'Journée clôturée et gains encaissés avec succès',
      closure: {
        _id: closureData._id.toString(),
        deliveryPerson: {
          _id: deliveryPerson._id.toString(),
          firstName: deliveryPerson.firstName,
          lastName: deliveryPerson.lastName
        },
        closedBy: cashier ? {
          _id: cashier._id.toString(),
          firstName: cashier.firstName,
          lastName: cashier.lastName
        } : null,
        date: closureData.date.toISOString(),
        totalOrders,
        completedOrders,
        totalAmount,
        paidAmount: totalPaidAmount,
        unpaidAmount,
        cashCollected: closureData.cashCollected,
        difference: closureData.difference,
        balanceEncaisse, // Montant à déposer en caisse (total - commissions)
        balanceRemaining, // 0
        totalCommission, // Total des commissions du livreur
        commissionDetails: commissionCalculation.commissions, // Détail par commande
        closedAt: closureData.closedAt.toISOString()
      }
    })
  } catch (error: any) {
    console.error('❌ Erreur lors de la clôture:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la clôture', details: error.message },
      { status: 500 }
    )
  }
}

// GET /api/caissiere/delivery-persons/close-day - Récupérer les clôtures
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    if (user.role !== 'CAISSIERE_BOUTIQUE' && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date')
    const month = searchParams.get('month')
    const preset = searchParams.get('preset') // day, week, month, year
    const rangeDays = parseInt(searchParams.get('rangeDays') || '0', 10)
    const deliveryPersonId = searchParams.get('deliveryPersonId')

    let query: any = {}

    // Filtrer par livreur
    if (deliveryPersonId) {
      query.deliveryPersonId = new ObjectId(deliveryPersonId)
    }

    // Filtrer par date (recherche par jour sans heure fixe)
    if (preset) {
      const end = new Date()
      end.setHours(23, 59, 59, 999)
      let start: Date
      switch (preset) {
        case 'day':
          start = new Date(end.getFullYear(), end.getMonth(), end.getDate(), 0, 0, 0, 0)
          break
        case 'week':
          start = new Date(end.getTime() - 6 * 24 * 60 * 60 * 1000)
          start.setHours(0, 0, 0, 0)
          break
        case 'month':
          start = new Date(end.getFullYear(), end.getMonth(), 1, 0, 0, 0, 0)
          break
        case 'year':
          start = new Date(end.getFullYear(), 0, 1, 0, 0, 0, 0)
          break
        default:
          start = new Date(end.getFullYear(), end.getMonth(), end.getDate(), 0, 0, 0, 0)
      }
      query.date = { $gte: start, $lte: end }
    } else if (date) {
      const endOfDay = new Date(date)
      endOfDay.setHours(23, 59, 59, 999)
      let startRange = new Date(date)
      startRange.setHours(0, 0, 0, 0)
      if (rangeDays > 1) {
        startRange = new Date(startRange.getTime() - (rangeDays - 1) * 24 * 60 * 60 * 1000)
      }
      query.date = { $gte: startRange, $lte: endOfDay }
    } else if (month) {
      const [year, monthNum] = month.split('-')
      const startDate = new Date(parseInt(year), parseInt(monthNum) - 1, 1, 0, 0, 0, 0)
      const endDate = new Date(parseInt(year), parseInt(monthNum), 1, 0, 0, 0, 0)
      query.date = { $gte: startDate, $lt: endDate }
    } else {
      const endOfDay = new Date()
      endOfDay.setHours(23, 59, 59, 999)
      const startRange = new Date(endOfDay.getTime() - 6 * 24 * 60 * 60 * 1000)
      startRange.setHours(0, 0, 0, 0)
      query.date = { $gte: startRange, $lte: endOfDay }
    }

    // Ajouter le filtre d'organisation
    const orgQuery = { ...query, ...buildOrganizationFilter(user) }
    const closures = await mongoClient.dailyClosures.find(orgQuery).sort({ date: -1 }).toArray()

    // Enrichir avec les infos des livreurs
    const enrichedClosures = await Promise.all(
      closures.map(async (closure) => {
        const deliveryPersonFilter = buildOrganizationFilter(user, {
          _id: closure.deliveryPersonId
        })
        const deliveryPerson = await mongoClient.users.findOne(deliveryPersonFilter)

        // Si caissière de boutique, vérifier que le livreur a des commandes pour sa boutique
        if ((user.role === 'CAISSIERE_BOUTIQUE' || user.role === 'GESTIONNAIRE_BOUTIQUE') && user.boutiqueId) {
          const boutiqueIdObjectId = typeof user.boutiqueId === 'string' ? new ObjectId(user.boutiqueId) : user.boutiqueId
          const orderInBoutique = await mongoClient.orders.findOne({
            assignedToId: closure.deliveryPersonId,
            boutiqueId: boutiqueIdObjectId
          })

          if (!orderInBoutique) {
            return null
          }
        }

        const closedBy = await mongoClient.users.findOne({
          _id: closure.closedBy
        })

        return {
          _id: closure._id.toString(),
          deliveryPerson: deliveryPerson ? {
            _id: deliveryPerson._id.toString(),
            firstName: deliveryPerson.firstName,
            lastName: deliveryPerson.lastName,
            phone: deliveryPerson.phone
          } : null,
          date: closure.date.toISOString(),
          closedBy: closedBy ? {
            _id: closedBy._id.toString(),
            firstName: closedBy.firstName,
            lastName: closedBy.lastName
          } : null,
          closedAt: closure.closedAt.toISOString(),
          totalOrders: closure.totalOrders,
          completedOrders: closure.completedOrders,
          totalAmount: closure.totalAmount,
          paidAmount: closure.paidAmount,
          unpaidAmount: closure.unpaidAmount,
          cashCollected: closure.cashCollected,
          difference: closure.difference,
          balanceEncaisse: closure.balanceEncaisse || 0,
          balanceRemaining: closure.balanceRemaining || 0,
          totalCommission: closure.totalCommission || 0,
          notes: closure.notes
        }
      })
    )

    // Filtrer les null (si caissière de boutique)
    const filteredClosures = enrichedClosures.filter(c => c !== null)

    return NextResponse.json({
      closures: filteredClosures,
      total: filteredClosures.length
    })
  } catch (error: any) {
    console.error('❌ Erreur lors de la récupération des clôtures:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération', details: error.message },
      { status: 500 }
    )
  }
}
