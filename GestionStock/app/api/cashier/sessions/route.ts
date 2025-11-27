import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'
import { ObjectId } from 'mongodb'

// GET /api/cashier/sessions - Récupérer les sessions
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    // Vérifier que c'est une caissière de boutique
    if (user.role !== 'CAISSIERE_BOUTIQUE' && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    // Récupérer les sessions de la caissière
    const sessions = await mongoClient.cashierSessions.find({
      cashierId: user._id
    })
      .sort({ openedAt: -1 })
      .limit(50)
      .toArray()

    // Trouver la session en cours
    const currentSession = sessions.find(s => s.status === 'OPEN')

    // Si une session est en cours, calculer les ventes en temps réel
    if (currentSession) {
      const sales = await mongoClient.orders.find({
        paidAt: { $gte: currentSession.openedAt },
        boutiqueId: user.boutiqueId ? new ObjectId(user.boutiqueId) : { $exists: true }
      }).toArray()

      currentSession.totalSales = sales.reduce((sum, order) => sum + order.totalAmount, 0)
      currentSession.totalTransactions = sales.length
    }

    return NextResponse.json({
      sessions: sessions.map(s => ({
        _id: s._id.toString(),
        openedAt: s.openedAt,
        closedAt: s.closedAt,
        openingBalance: s.openingBalance,
        closingBalance: s.closingBalance,
        expectedBalance: s.expectedBalance,
        difference: s.difference,
        totalSales: s.totalSales || 0,
        totalTransactions: s.totalTransactions || 0,
        status: s.status,
        notes: s.notes
      })),
      currentSession: currentSession ? {
        _id: currentSession._id.toString(),
        openedAt: currentSession.openedAt,
        openingBalance: currentSession.openingBalance,
        totalSales: currentSession.totalSales || 0,
        totalTransactions: currentSession.totalTransactions || 0,
        status: currentSession.status
      } : null
    })
  } catch (error: any) {
    console.error('Erreur lors de la récupération des sessions:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des sessions' },
      { status: 500 }
    )
  }
}

