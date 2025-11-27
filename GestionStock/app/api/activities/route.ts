import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'

export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const { searchParams } = new URL(request.url)
    const role = searchParams.get('role')
    const boutiqueId = searchParams.get('boutiqueId')

    let activities: unknown[] = []

    // Récupérer les activités selon le rôle
    if (role === 'ADMIN' || role === 'GESTIONNAIRE_STOCK') {
      // Pour admin et gestionnaire de stock, récupérer toutes les activités
      activities = []
    } else if (role === 'GESTIONNAIRE_BOUTIQUE' && boutiqueId) {
      // Pour le gestionnaire de boutique, récupérer les activités de sa boutique
      activities = []
    }

    return NextResponse.json({ activities })
  } catch (error) {
    console.error('Erreur lors de la récupération des activités:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}
