import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'
import { ObjectId } from 'mongodb'

// GET /api/delivery-persons/[id]/payments - Récupérer les gains versés à la boutique pour un livreur
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    const { id } = await params
    const targetDeliveryPersonId = new ObjectId(id)
    
    // Vérifier les permissions : admin ou le livreur lui-même
    const isSelf = user.id === id
    if (user.role !== 'ADMIN' && !isSelf) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    // Récupérer les paramètres de filtrage
    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date')
    const preset = searchParams.get('preset') || 'all' // all, day, week, month, year

    // Construire le filtre de date
    let dateFilter: any = {}
    if (preset === 'day' && date) {
      const startOfDay = new Date(date)
      startOfDay.setHours(0, 0, 0, 0)
      const endOfDay = new Date(date)
      endOfDay.setHours(23, 59, 59, 999)
      dateFilter.date = { $gte: startOfDay, $lte: endOfDay }
    } else if (preset === 'week') {
      const endOfDay = new Date()
      endOfDay.setHours(23, 59, 59, 999)
      const startRange = new Date(endOfDay.getTime() - 6 * 24 * 60 * 60 * 1000)
      startRange.setHours(0, 0, 0, 0)
      dateFilter.date = { $gte: startRange, $lte: endOfDay }
    } else if (preset === 'month') {
      const now = new Date()
      const startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
      const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0)
      dateFilter.date = { $gte: startDate, $lt: endDate }
    } else if (preset === 'year') {
      const now = new Date()
      const startDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0)
      const endDate = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0, 0)
      dateFilter.date = { $gte: startDate, $lt: endDate }
    }

    // Récupérer les clôtures pour ce livreur avec filtrage
    const closures = await mongoClient.dailyClosures
      .find({
        deliveryPersonId: targetDeliveryPersonId,
        ...dateFilter
      })
      .sort({ closedAt: -1 })
      .toArray()

    // Enrichir avec les infos de la caissière
    const payments = await Promise.all(
      closures.map(async (closure) => {
        const cashier = await mongoClient.users.findOne({ _id: closure.closedBy })
        
        return {
          _id: closure._id.toString(),
          date: closure.date.toISOString(),
          closedAt: closure.closedAt.toISOString(),
          amount: closure.balanceEncaisse ?? closure.cashCollected ?? closure.paidAmount ?? 0,
          cashCollected: closure.cashCollected || 0,
          cashier: cashier ? {
            _id: cashier._id.toString(),
            firstName: cashier.firstName,
            lastName: cashier.lastName
          } : null,
          totalOrders: closure.totalOrders,
          totalAmount: closure.totalAmount,
          paidAmount: closure.paidAmount,
          totalCommission: closure.totalCommission || 0,
          commissionDetails: closure.commissionDetails || []
        }
      })
    )

    return NextResponse.json({
      payments,
      total: payments.length,
      totalAmount: payments.reduce((sum, p) => sum + p.amount, 0)
    })
  } catch (error: any) {
    console.error('❌ Erreur lors de la récupération des paiements:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des paiements', details: error.message },
      { status: 500 }
    )
  }
}

