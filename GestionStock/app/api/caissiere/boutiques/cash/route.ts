import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'
import { ObjectId } from 'mongodb'
import { buildOrganizationFilter } from '@/lib/tenant'

// GET /api/caissiere/boutiques/cash - Voir les caisses de toutes les boutiques
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    // Seuls les admins et caissières peuvent voir
    if (user.role !== 'ADMIN' && user.role !== 'CAISSIERE_BOUTIQUE') {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0]

    // Date du jour
    const startDate = new Date(date)
    startDate.setHours(0, 0, 0, 0)
    const endDate = new Date(date)
    endDate.setHours(23, 59, 59, 999)
    
    // Dates pour les clôtures (réutilisées dans la boucle)
    const startOfDay = new Date(date)
    startOfDay.setHours(0, 0, 0, 0)
    const endOfDay = new Date(date)
    endOfDay.setHours(23, 59, 59, 999)

    // Récupérer toutes les boutiques (ou juste celle de la caissière) - filtrées par organisation
    let boutiques
    if (user.role === 'CAISSIERE_BOUTIQUE' && user.boutiqueId) {
      const boutiqueFilter = buildOrganizationFilter(user, { _id: new ObjectId(user.boutiqueId) })
      const boutique = await mongoClient.boutiques.findOne(boutiqueFilter)
      boutiques = boutique ? [boutique] : []
    } else {
      const orgFilter = buildOrganizationFilter(user)
      boutiques = await mongoClient.boutiques.find(orgFilter).toArray()
    }

    // Pour chaque boutique, calculer les stats de caisse
    const cashStats = await Promise.all(
      boutiques.map(async (boutique) => {
        try {
          // Convertir boutique._id en ObjectId si nécessaire
          const boutiqueId = typeof boutique._id === 'string' 
            ? new ObjectId(boutique._id) 
            : boutique._id

          // Récupérer toutes les commandes de la boutique pour la journée
          const orders = await mongoClient.orders.find({
            boutiqueId: boutiqueId,
            createdAt: { $gte: startDate, $lte: endDate }
          }).toArray()

          // Récupérer les livreurs de la boutique
          const deliveryPersons = await mongoClient.users.find({
            role: 'LIVREUR',
            boutiqueId: boutiqueId
          }).toArray()

          // Stats par livreur
          const deliveryPersonStats = await Promise.all(
            deliveryPersons.map(async (dp) => {
              try {
                const dpId = typeof dp._id === 'string' ? new ObjectId(dp._id) : dp._id
                
                const dpOrders = orders.filter(o => {
                  if (!o.assignedToId) return false
                  const assignedId = typeof o.assignedToId === 'string' 
                    ? new ObjectId(o.assignedToId) 
                    : o.assignedToId
                  return assignedId.toString() === dpId.toString()
                })

                const totalOrders = dpOrders.length
                const totalAmount = dpOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0)
                
                // Calculer le montant payé : commandes DELIVERED avec paidAt, ou PAID/CLOSED
                const paidAmount = dpOrders.reduce((sum, o) => {
                  if (o.status === 'PAID' || o.status === 'CLOSED') {
                    return sum + (o.totalAmount || 0)
                  } else if (o.status === 'DELIVERED' && o.paidAt) {
                    return sum + (o.totalAmount || 0)
                  }
                  return sum
                }, 0)

                // Vérifier si la journée est clôturée (chercher dans toute la journée)
                let closure = null
                try {
                  closure = await mongoClient.dailyClosures.findOne({
                    deliveryPersonId: dpId,
                    date: { $gte: startOfDay, $lte: endOfDay }
                  })
                } catch (closureError) {
                  console.error(`Erreur lors de la récupération de la clôture pour ${dpId}:`, closureError)
                }

                return {
                  deliveryPerson: {
                    _id: dpId.toString(),
                    firstName: dp.firstName || '',
                    lastName: dp.lastName || '',
                    phone: dp.phone || ''
                  },
                  totalOrders,
                  totalAmount,
                  paidAmount,
                  unpaidAmount: totalAmount - paidAmount,
                  isClosed: !!closure,
                  closure: closure ? {
                    closedAt: closure.closedAt,
                    cashCollected: closure.cashCollected || 0,
                    difference: closure.difference || 0
                  } : null
                }
              } catch (dpError) {
                console.error(`Erreur lors du traitement du livreur ${dp._id}:`, dpError)
                return null
              }
            })
          )

          // Filtrer les nulls
          const validDeliveryPersonStats = deliveryPersonStats.filter(dp => dp !== null)

          // Totaux pour la boutique
          const totalOrders = orders.length
          const totalAmount = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0)
          
          // Calculer le montant payé : commandes DELIVERED avec paidAt, ou PAID/CLOSED
          const paidAmount = orders.reduce((sum, o) => {
            if (o.status === 'PAID' || o.status === 'CLOSED') {
              return sum + (o.totalAmount || 0)
            } else if (o.status === 'DELIVERED' && o.paidAt) {
              return sum + (o.totalAmount || 0)
            }
            return sum
          }, 0)
          
          const unpaidAmount = totalAmount - paidAmount

          // Calculer le cash collecté total
          const totalCashCollected = validDeliveryPersonStats.reduce(
            (sum, dp) => sum + (dp.closure?.cashCollected || 0), 
            0
          )

          return {
            boutique: {
              _id: boutiqueId.toString(),
              name: boutique.name || 'Sans nom',
              address: boutique.address || '',
              phone: boutique.phone || ''
            },
            totalOrders,
            totalAmount,
            paidAmount,
            unpaidAmount,
            totalCashCollected,
            difference: totalCashCollected - paidAmount,
            deliveryPersons: validDeliveryPersonStats,
            closedDeliveryPersons: validDeliveryPersonStats.filter(dp => dp.isClosed).length,
            totalDeliveryPersons: validDeliveryPersonStats.length
          }
        } catch (boutiqueError) {
          console.error(`Erreur lors du traitement de la boutique ${boutique._id}:`, boutiqueError)
          // Retourner un objet vide pour cette boutique
          return {
            boutique: {
              _id: (typeof boutique._id === 'string' ? boutique._id : boutique._id.toString()),
              name: boutique.name || 'Sans nom',
              address: boutique.address || '',
              phone: boutique.phone || ''
            },
            totalOrders: 0,
            totalAmount: 0,
            paidAmount: 0,
            unpaidAmount: 0,
            totalCashCollected: 0,
            difference: 0,
            deliveryPersons: [],
            closedDeliveryPersons: 0,
            totalDeliveryPersons: 0
          }
        }
      })
    )

    // Totaux globaux
    const globalTotals = {
      totalBoutiques: cashStats.length,
      totalOrders: cashStats.reduce((sum, b) => sum + b.totalOrders, 0),
      totalAmount: cashStats.reduce((sum, b) => sum + b.totalAmount, 0),
      paidAmount: cashStats.reduce((sum, b) => sum + b.paidAmount, 0),
      unpaidAmount: cashStats.reduce((sum, b) => sum + b.unpaidAmount, 0),
      totalCashCollected: cashStats.reduce((sum, b) => sum + b.totalCashCollected, 0),
      totalDeliveryPersons: cashStats.reduce((sum, b) => sum + b.totalDeliveryPersons, 0),
      closedDeliveryPersons: cashStats.reduce((sum, b) => sum + b.closedDeliveryPersons, 0)
    }

    return NextResponse.json({
      date,
      globalTotals,
      boutiques: cashStats
    })
  } catch (error: any) {
    console.error('❌ Erreur lors de la récupération des caisses:')
    console.error('Message:', error.message)
    console.error('Stack:', error.stack)
    console.error('Type:', typeof error)
    console.error('Error object:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { 
        error: 'Erreur lors de la récupération des caisses',
        details: error.message || 'Erreur inconnue',
        type: error.name || 'UnknownError'
      },
      { status: 500 }
    )
  }
}

