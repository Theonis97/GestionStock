import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'
import { ObjectId } from 'mongodb'

// POST /api/cashier/deliveries/:id/validate - Valider une livraison
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    // Vérifier que c'est une caissière de boutique
    if (user.role !== 'CAISSIERE_BOUTIQUE' && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    // Récupérer la commande
    const order = await mongoClient.orders.findOne({ _id: new ObjectId(params.id) })
    
    if (!order) {
      return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 })
    }

    // Vérifier que la commande appartient à la boutique de la caissière
    if (user.role === 'CAISSIERE_BOUTIQUE' && user.boutiqueId) {
      if (order.boutiqueId.toString() !== user.boutiqueId) {
        return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
      }
    }

    // Vérifier que la commande est livrée et pas déjà validée
    if (order.status !== 'DELIVERED') {
      return NextResponse.json({ error: 'Seules les livraisons effectuées peuvent être validées' }, { status: 400 })
    }

    if (order.validatedAt) {
      return NextResponse.json({ error: 'Cette livraison est déjà validée' }, { status: 400 })
    }

    // Valider la livraison
    await mongoClient.orders.updateOne(
      { _id: new ObjectId(params.id) },
      {
        $set: {
          validatedAt: new Date(),
          validatedBy: user._id,
          updatedAt: new Date()
        }
      }
    )

    console.log(`✅ Livraison ${order.orderNumber} validée par ${user.firstName} ${user.lastName}`)

    return NextResponse.json({
      message: 'Livraison validée avec succès'
    })
  } catch (error: any) {
    console.error('Erreur lors de la validation de la livraison:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la validation de la livraison' },
      { status: 500 }
    )
  }
}

