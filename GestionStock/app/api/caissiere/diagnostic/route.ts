import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'
import { ObjectId } from 'mongodb'

/**
 * Endpoint de diagnostic pour identifier les problèmes de récupération des transactions
 * GET /api/caissiere/diagnostic
 */
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    if (user.role !== 'CAISSIERE_BOUTIQUE' && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    if (user.role === 'CAISSIERE_BOUTIQUE' && !user.boutiqueId) {
      return NextResponse.json({ 
        error: 'Votre compte n\'est pas associé à une boutique',
        diagnostic: {
          step: 'CAISSIERE_CHECK',
          status: 'ERROR',
          message: 'La caissière n\'a pas de boutiqueId'
        }
      }, { status: 400 })
    }

    const boutiqueId = user.boutiqueId
    const boutiqueIdObjectId = typeof boutiqueId === 'string' ? new ObjectId(boutiqueId) : boutiqueId

    const diagnostic: any = {
      caissiere: {
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        boutiqueId: boutiqueId
      },
      boutique: null,
      livreurs: {
        total: 0,
        dansBoutique: 0,
        actifs: 0,
        liste: []
      },
      commandes: {
        totalPourBoutique: 0,
        avecLivreur: 0,
        aujourdhui: 0,
        details: []
      },
      problemes: []
    }

    // 1. Vérifier la boutique
    const boutique = await mongoClient.boutiques.findOne({ _id: boutiqueIdObjectId })
    if (!boutique) {
      diagnostic.problemes.push({
        type: 'BOUTIQUE_NOT_FOUND',
        message: `Boutique avec ID ${boutiqueId} non trouvée`,
        severity: 'CRITICAL'
      })
      return NextResponse.json({ diagnostic })
    }
    diagnostic.boutique = {
      _id: boutique._id.toString(),
      name: boutique.name,
      address: boutique.address
    }

    // 2. Analyser les livreurs
    const allDeliveryPersons = await mongoClient.users.find({ role: 'LIVREUR' }).toArray()
    diagnostic.livreurs.total = allDeliveryPersons.length

    const deliveryPersonsInBoutique = await mongoClient.users.find({
      role: 'LIVREUR',
      boutiqueId: boutiqueIdObjectId
    }).toArray()
    diagnostic.livreurs.dansBoutique = deliveryPersonsInBoutique.length

    const activeDeliveryPersons = deliveryPersonsInBoutique.filter(dp => dp.isActive !== false)
    diagnostic.livreurs.actifs = activeDeliveryPersons.length

    diagnostic.livreurs.liste = deliveryPersonsInBoutique.map(dp => ({
      _id: dp._id.toString(),
      firstName: dp.firstName,
      lastName: dp.lastName,
      isActive: dp.isActive !== false,
      boutiqueId: dp.boutiqueId?.toString()
    }))

    // 3. Analyser les commandes
    const allOrdersForBoutique = await mongoClient.orders.find({
      boutiqueId: boutiqueIdObjectId
    }).toArray()
    diagnostic.commandes.totalPourBoutique = allOrdersForBoutique.length

    const ordersWithDeliveryPersons = allOrdersForBoutique.filter(o => o.assignedToId)
    diagnostic.commandes.avecLivreur = ordersWithDeliveryPersons.length

    // Commandes d'aujourd'hui
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const endOfDay = new Date()
    endOfDay.setHours(23, 59, 59, 999)

    const ordersToday = await mongoClient.orders.find({
      boutiqueId: boutiqueIdObjectId,
      $or: [
        { createdAt: { $gte: today, $lte: endOfDay } },
        { deliveredAt: { $gte: today, $lte: endOfDay } },
        { paidAt: { $gte: today, $lte: endOfDay } }
      ]
    }).toArray()
    diagnostic.commandes.aujourdhui = ordersToday.length

    // 4. Identifier les problèmes
    if (diagnostic.livreurs.actifs === 0) {
      diagnostic.problemes.push({
        type: 'NO_ACTIVE_DELIVERY_PERSONS',
        message: 'Aucun livreur actif trouvé pour cette boutique',
        severity: 'CRITICAL',
        solution: 'Vérifiez que les livreurs ont bien un boutiqueId correspondant et isActive !== false'
      })
    }

    // Vérifier les livreurs assignés aux commandes
    const assignedDeliveryPersonIds = [...new Set(ordersWithDeliveryPersons.map(o => o.assignedToId?.toString()).filter(Boolean))]
    
    for (const dpId of assignedDeliveryPersonIds) {
      const dp = await mongoClient.users.findOne({ 
        _id: new ObjectId(dpId),
        role: 'LIVREUR'
      })
      
      if (dp) {
        const dpBoutiqueId = dp.boutiqueId?.toString()
        const targetBoutiqueId = boutiqueIdObjectId.toString()
        
        if (dpBoutiqueId !== targetBoutiqueId) {
          const ordersForThisDP = ordersWithDeliveryPersons.filter(o => o.assignedToId.toString() === dpId)
          diagnostic.problemes.push({
            type: 'DELIVERY_PERSON_WRONG_BOUTIQUE',
            message: `Livreur ${dp.firstName} ${dp.lastName} a ${ordersForThisDP.length} commandes mais boutiqueId incorrect`,
            severity: 'CRITICAL',
            deliveryPerson: {
              _id: dp._id.toString(),
              name: `${dp.firstName} ${dp.lastName}`,
              currentBoutiqueId: dpBoutiqueId || 'NULL',
              expectedBoutiqueId: targetBoutiqueId,
              ordersCount: ordersForThisDP.length
            },
            solution: `db.users.updateOne({ _id: ObjectId("${dp._id}") }, { $set: { boutiqueId: ObjectId("${targetBoutiqueId}") } })`
          })
        }
      }
    }

    if (diagnostic.commandes.avecLivreur === 0 && diagnostic.commandes.totalPourBoutique > 0) {
      diagnostic.problemes.push({
        type: 'NO_ASSIGNED_ORDERS',
        message: 'Des commandes existent mais aucune n\'a de livreur assigné',
        severity: 'WARNING'
      })
    }

    // 5. Résumé
    diagnostic.resume = {
      status: diagnostic.problemes.length === 0 ? 'OK' : 'PROBLEMS_FOUND',
      livreursOk: diagnostic.livreurs.actifs > 0,
      commandesOk: diagnostic.commandes.avecLivreur > 0,
      correspondanceOk: diagnostic.problemes.filter(p => p.type === 'DELIVERY_PERSON_WRONG_BOUTIQUE').length === 0
    }

    return NextResponse.json({ diagnostic })

  } catch (error: any) {
    console.error('❌ Erreur diagnostic:', error)
    return NextResponse.json({
      error: 'Erreur lors du diagnostic',
      details: error.message,
      stack: error.stack
    }, { status: 500 })
  }
}

