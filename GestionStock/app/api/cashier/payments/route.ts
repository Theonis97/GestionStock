import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'
import { ObjectId } from 'mongodb'

// GET /api/cashier/payments - Récupérer les paiements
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

    // Construire le filtre de base - Filtrer par createdAt OU deliveredAt OU paidAt
    // Pour capturer toutes les transactions du jour (même si créées avant)
    let baseFilter: any = {
      assignedToId: { $ne: null },
      status: { $in: ['DELIVERED', 'PAID', 'CLOSED'] },
      $or: [
        { createdAt: { $gte: startDate, $lte: endDate } },
        { deliveredAt: { $gte: startDate, $lte: endDate } },
        { paidAt: { $gte: startDate, $lte: endDate } }
      ]
    }

    // Si caissière de boutique, filtrer par boutique de la commande uniquement
    // On ne filtre plus par boutiqueId du livreur car les données peuvent être incohérentes
    if (user.role === 'CAISSIERE_BOUTIQUE' && user.boutiqueId) {
      const boutiqueIdObjectId = new ObjectId(user.boutiqueId)
      baseFilter.boutiqueId = boutiqueIdObjectId
    }

    // Récupérer les commandes
    const orders = await mongoClient.orders.find(baseFilter).toArray()
    
    console.log(`📊 ${orders.length} commandes trouvées pour la date ${date}`)

    // Enrichir avec les infos des livreurs et clients
    const payments = await Promise.all(
      orders.map(async (order) => {
        const deliveryPerson = await mongoClient.users.findOne({ _id: order.assignedToId })
        const client = await mongoClient.clients.findOne({ _id: order.clientId })

        return {
          _id: order._id.toString(),
          orderId: order._id.toString(),
          orderNumber: order.orderNumber,
          amount: order.totalAmount,
          paymentMethod: order.paymentMethod || 'CASH',
          status: (order.paidAt || order.status === 'PAID' || order.status === 'CLOSED') ? 'PAID' : 'PENDING',
          paidAt: order.paidAt || order.deliveredAt || order.createdAt,
          deliveredAt: order.deliveredAt,
          createdAt: order.createdAt,
          deliveryPerson: deliveryPerson ? {
            _id: deliveryPerson._id.toString(),
            firstName: deliveryPerson.firstName,
            lastName: deliveryPerson.lastName,
            phone: deliveryPerson.phone
          } : null,
          client: client ? {
            firstName: client.firstName,
            lastName: client.lastName,
            phone: client.phone
          } : null
        }
      })
    )

    // Filtrer les paiements qui ont un livreur et un client
    const validPayments = payments.filter(p => p.deliveryPerson && p.client)
    
    // Trier par date de création (plus récentes en premier)
    validPayments.sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime()
      const dateB = new Date(b.createdAt).getTime()
      return dateB - dateA
    })

    return NextResponse.json({
      date,
      payments: validPayments
    })
  } catch (error: any) {
    console.error('Erreur lors de la récupération des paiements:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des paiements' },
      { status: 500 }
    )
  }
}

