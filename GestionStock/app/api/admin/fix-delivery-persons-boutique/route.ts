import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth'
import { ObjectId } from 'mongodb'

/**
 * Endpoint pour corriger automatiquement les livreurs avec un mauvais boutiqueId
 * POST /api/admin/fix-delivery-persons-boutique
 * Body: { boutiqueId: string }
 */
export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    // Admins et caissières peuvent utiliser cet endpoint
    if (user.role !== 'ADMIN' && user.role !== 'CAISSIERE_BOUTIQUE') {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    const body = await request.json()
    let boutiqueId = body.boutiqueId

    // Si c'est une caissière, utiliser sa boutique automatiquement
    if (user.role === 'CAISSIERE_BOUTIQUE') {
      if (!user.boutiqueId) {
        return NextResponse.json({ 
          error: 'Votre compte n\'est pas associé à une boutique' 
        }, { status: 400 })
      }
      boutiqueId = user.boutiqueId
    }

    if (!boutiqueId) {
      return NextResponse.json({ error: 'boutiqueId requis' }, { status: 400 })
    }

    const boutiqueIdObjectId = new ObjectId(boutiqueId)

    // Vérifier que la boutique existe
    const boutique = await mongoClient.boutiques.findOne({ _id: boutiqueIdObjectId })
    if (!boutique) {
      return NextResponse.json({ error: 'Boutique non trouvée' }, { status: 404 })
    }

    const corrections: any[] = []
    const errors: any[] = []

    // 1. Trouver toutes les commandes de cette boutique avec des livreurs assignés
    const orders = await mongoClient.orders.find({
      boutiqueId: boutiqueIdObjectId,
      assignedToId: { $ne: null }
    }).toArray()

    console.log(`📦 ${orders.length} commandes trouvées pour la boutique ${boutique.name}`)

    // 2. Récupérer les IDs uniques des livreurs assignés
    const assignedDeliveryPersonIds = [...new Set(orders.map(o => o.assignedToId?.toString()).filter(Boolean))]

    console.log(`👥 ${assignedDeliveryPersonIds.length} livreurs uniques trouvés`)

    // 3. Vérifier et corriger chaque livreur
    for (const dpId of assignedDeliveryPersonIds) {
      try {
        const deliveryPerson = await mongoClient.users.findOne({
          _id: new ObjectId(dpId),
          role: 'LIVREUR'
        })

        if (!deliveryPerson) {
          errors.push({
            deliveryPersonId: dpId,
            error: 'Livreur non trouvé'
          })
          continue
        }

        const currentBoutiqueId = deliveryPerson.boutiqueId?.toString()
        const targetBoutiqueId = boutiqueIdObjectId.toString()

        if (currentBoutiqueId !== targetBoutiqueId) {
          const ordersForThisDP = orders.filter(o => o.assignedToId?.toString() === dpId)

          // Corriger le boutiqueId
          await mongoClient.users.updateOne(
            { _id: new ObjectId(dpId) },
            { $set: { boutiqueId: boutiqueIdObjectId } }
          )

          corrections.push({
            deliveryPersonId: dpId,
            name: `${deliveryPerson.firstName} ${deliveryPerson.lastName}`,
            oldBoutiqueId: currentBoutiqueId || 'NULL',
            newBoutiqueId: targetBoutiqueId,
            ordersCount: ordersForThisDP.length,
            status: 'CORRECTED'
          })

          console.log(`✅ Corrigé: ${deliveryPerson.firstName} ${deliveryPerson.lastName} (${ordersForThisDP.length} commandes)`)
        } else {
          corrections.push({
            deliveryPersonId: dpId,
            name: `${deliveryPerson.firstName} ${deliveryPerson.lastName}`,
            boutiqueId: currentBoutiqueId,
            ordersCount: orders.filter(o => o.assignedToId?.toString() === dpId).length,
            status: 'ALREADY_CORRECT'
          })
        }
      } catch (error: any) {
        errors.push({
          deliveryPersonId: dpId,
          error: error.message
        })
      }
    }

    // 4. Vérifier aussi les livreurs qui ont déjà le bon boutiqueId mais qui n'ont pas de commandes
    const deliveryPersonsInBoutique = await mongoClient.users.find({
      role: 'LIVREUR',
      boutiqueId: boutiqueIdObjectId
    }).toArray()

    const livreursSansCommandes = deliveryPersonsInBoutique.filter(dp => {
      const dpId = dp._id.toString()
      return !assignedDeliveryPersonIds.includes(dpId)
    })

    return NextResponse.json({
      success: true,
      boutique: {
        _id: boutique._id.toString(),
        name: boutique.name
      },
      summary: {
        totalOrders: orders.length,
        uniqueDeliveryPersons: assignedDeliveryPersonIds.length,
        correctionsMade: corrections.filter(c => c.status === 'CORRECTED').length,
        alreadyCorrect: corrections.filter(c => c.status === 'ALREADY_CORRECT').length,
        errors: errors.length,
        deliveryPersonsInBoutique: deliveryPersonsInBoutique.length,
        deliveryPersonsWithoutOrders: livreursSansCommandes.length
      },
      corrections,
      errors,
      deliveryPersonsWithoutOrders: livreursSansCommandes.map(dp => ({
        _id: dp._id.toString(),
        name: `${dp.firstName} ${dp.lastName}`,
        isActive: dp.isActive !== false
      }))
    })

  } catch (error: any) {
    console.error('❌ Erreur lors de la correction:', error)
    return NextResponse.json({
      error: 'Erreur lors de la correction',
      details: error.message
    }, { status: 500 })
  }
}

