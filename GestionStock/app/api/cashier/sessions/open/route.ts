import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'
import { ObjectId } from 'mongodb'

// POST /api/cashier/sessions/open - Ouvrir une session
export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    // Vérifier que c'est une caissière de boutique
    if (user.role !== 'CAISSIERE_BOUTIQUE' && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    // Vérifier qu'il n'y a pas déjà une session ouverte
    const existingSession = await mongoClient.cashierSessions.findOne({
      cashierId: user._id,
      status: 'OPEN'
    })

    if (existingSession) {
      return NextResponse.json({ error: 'Vous avez déjà une session ouverte' }, { status: 400 })
    }

    const body = await request.json()
    const { openingBalance } = body

    if (openingBalance === undefined || openingBalance < 0) {
      return NextResponse.json({ error: 'Solde d\'ouverture invalide' }, { status: 400 })
    }

    // Créer la nouvelle session
    const newSession = {
      _id: new ObjectId(),
      cashierId: user._id,
      boutiqueId: user.boutiqueId ? new ObjectId(user.boutiqueId) : null,
      openedAt: new Date(),
      openingBalance: parseFloat(openingBalance),
      totalSales: 0,
      totalTransactions: 0,
      status: 'OPEN',
      createdAt: new Date(),
      updatedAt: new Date()
    }

    await mongoClient.cashierSessions.insertOne(newSession)

    console.log(`✅ Session ouverte par ${user.firstName} ${user.lastName} avec ${openingBalance} FCFA`)

    return NextResponse.json({
      message: 'Session ouverte avec succès',
      session: {
        _id: newSession._id.toString(),
        openedAt: newSession.openedAt,
        openingBalance: newSession.openingBalance,
        status: newSession.status
      }
    })
  } catch (error: any) {
    console.error('Erreur lors de l\'ouverture de la session:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de l\'ouverture de la session' },
      { status: 500 }
    )
  }
}

