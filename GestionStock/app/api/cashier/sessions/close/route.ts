import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'
import { ObjectId } from 'mongodb'

// POST /api/cashier/sessions/close - Clôturer une session
export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    // Vérifier que c'est une caissière de boutique
    if (user.role !== 'CAISSIERE_BOUTIQUE' && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    // Trouver la session ouverte
    const openSession = await mongoClient.cashierSessions.findOne({
      cashierId: user._id,
      status: 'OPEN'
    })

    if (!openSession) {
      return NextResponse.json({ error: 'Aucune session ouverte trouvée' }, { status: 400 })
    }

    const body = await request.json()
    const { closingBalance, notes } = body

    if (closingBalance === undefined || closingBalance < 0) {
      return NextResponse.json({ error: 'Solde de clôture invalide' }, { status: 400 })
    }

    // Calculer les ventes de la session
    const sales = await mongoClient.orders.find({
      paidAt: { $gte: openSession.openedAt },
      boutiqueId: openSession.boutiqueId
    }).toArray()

    const totalSales = sales.reduce((sum, order) => sum + order.totalAmount, 0)
    const totalTransactions = sales.length
    const expectedBalance = openSession.openingBalance + totalSales
    const difference = parseFloat(closingBalance) - expectedBalance

    // Clôturer la session
    await mongoClient.cashierSessions.updateOne(
      { _id: openSession._id },
      {
        $set: {
          closedAt: new Date(),
          closingBalance: parseFloat(closingBalance),
          totalSales,
          totalTransactions,
          expectedBalance,
          difference,
          notes: notes || '',
          status: 'CLOSED',
          updatedAt: new Date()
        }
      }
    )

    console.log(`✅ Session clôturée par ${user.firstName} ${user.lastName}`)
    console.log(`   Ouverture: ${openSession.openingBalance} FCFA`)
    console.log(`   Ventes: ${totalSales} FCFA (${totalTransactions} transactions)`)
    console.log(`   Attendu: ${expectedBalance} FCFA`)
    console.log(`   Réel: ${closingBalance} FCFA`)
    console.log(`   Écart: ${difference} FCFA`)

    return NextResponse.json({
      message: 'Session clôturée avec succès',
      session: {
        _id: openSession._id.toString(),
        openedAt: openSession.openedAt,
        closedAt: new Date(),
        openingBalance: openSession.openingBalance,
        closingBalance: parseFloat(closingBalance),
        totalSales,
        totalTransactions,
        expectedBalance,
        difference,
        notes: notes || ''
      }
    })
  } catch (error: any) {
    console.error('Erreur lors de la clôture de la session:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la clôture de la session' },
      { status: 500 }
    )
  }
}

