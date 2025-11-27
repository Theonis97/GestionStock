import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { ObjectId } from 'mongodb'
import { requireAuth } from '@/lib/auth'

// POST - Attribuer des zones à un livreur
export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()

    const authResult = await requireAuth(request)
    if (!authResult.authorized || !authResult.user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    // Seuls les admins et gestionnaires peuvent attribuer des zones
    if (!['ADMIN', 'GESTIONNAIRE_BOUTIQUE'].includes(authResult.user.role)) {
      return NextResponse.json({ error: 'Permission refusée' }, { status: 403 })
    }

    const body = await request.json()
    const { deliveryPersonId, zoneIds } = body

    // Validation
    if (!deliveryPersonId || !Array.isArray(zoneIds)) {
      return NextResponse.json({ 
        error: 'Données invalides (deliveryPersonId et zoneIds[] requis)' 
      }, { status: 400 })
    }

    // Vérifier que le livreur existe
    const deliveryPerson = await mongoClient.users.findOne({ 
      _id: new ObjectId(deliveryPersonId),
      role: 'LIVREUR'
    })

    if (!deliveryPerson) {
      return NextResponse.json({ error: 'Livreur introuvable' }, { status: 404 })
    }

    // Vérifier les permissions pour ce livreur
    if (authResult.user.role === 'GESTIONNAIRE_BOUTIQUE') {
      if (deliveryPerson.boutiqueId?.toString() !== authResult.user.boutiqueId?.toString()) {
        return NextResponse.json({ 
          error: 'Vous ne pouvez gérer que les livreurs de votre boutique' 
        }, { status: 403 })
      }
    }

    // Convertir les IDs de zones
    const zoneObjectIds = zoneIds.map(id => new ObjectId(id))

    // Vérifier que toutes les zones existent et appartiennent à la même boutique
    const zones = await mongoClient.deliveryZones.find({
      _id: { $in: zoneObjectIds }
    }).toArray()

    if (zones.length !== zoneIds.length) {
      return NextResponse.json({ error: 'Certaines zones sont introuvables' }, { status: 404 })
    }

    // Vérifier que toutes les zones appartiennent à la boutique du livreur
    const invalidZones = zones.filter(zone => 
      zone.boutiqueId.toString() !== deliveryPerson.boutiqueId?.toString()
    )

    if (invalidZones.length > 0) {
      return NextResponse.json({ 
        error: 'Certaines zones n\'appartiennent pas à la boutique du livreur' 
      }, { status: 400 })
    }

    // Mettre à jour les zones du livreur
    await mongoClient.users.updateOne(
      { _id: new ObjectId(deliveryPersonId) },
      { 
        $set: { 
          deliveryZoneIds: zoneObjectIds,
          updatedAt: new Date()
        } 
      }
    )

    console.log(`✅ Zones attribuées à ${deliveryPerson.firstName} ${deliveryPerson.lastName}: ${zones.map(z => z.name).join(', ')}`)

    return NextResponse.json({
      message: 'Zones attribuées avec succès',
      deliveryPerson: {
        _id: deliveryPerson._id.toString(),
        firstName: deliveryPerson.firstName,
        lastName: deliveryPerson.lastName,
        phone: deliveryPerson.phone
      },
      zones: zones.map(zone => ({
        _id: zone._id.toString(),
        name: zone.name,
        color: zone.color
      }))
    })
  } catch (error: any) {
    console.error('Erreur lors de l\'attribution des zones:', error)
    return NextResponse.json({ error: 'Erreur serveur', details: error.message }, { status: 500 })
  }
}

// GET - Récupérer les zones d'un livreur
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()

    // requireAuth retourne directement l'utilisateur ou lance une erreur
    const user = await requireAuth(request)

    const { searchParams } = new URL(request.url)
    const deliveryPersonId = searchParams.get('deliveryPersonId')

    if (!deliveryPersonId) {
      return NextResponse.json({ error: 'deliveryPersonId requis' }, { status: 400 })
    }

    const deliveryPerson = await mongoClient.users.findOne({ 
      _id: new ObjectId(deliveryPersonId),
      role: 'LIVREUR'
    })

    if (!deliveryPerson) {
      return NextResponse.json({ error: 'Livreur introuvable' }, { status: 404 })
    }

    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE') {
      if (deliveryPerson.boutiqueId?.toString() !== user.boutiqueId?.toString()) {
        return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
      }
    } else if (user.role === 'LIVREUR') {
      if (deliveryPerson._id.toString() !== user.id) {
        return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
      }
    }

    // Récupérer les zones
    const zones = deliveryPerson.deliveryZoneIds && deliveryPerson.deliveryZoneIds.length > 0
      ? await mongoClient.deliveryZones.find({
          _id: { $in: deliveryPerson.deliveryZoneIds }
        }).toArray()
      : []

    return NextResponse.json({
      deliveryPerson: {
        _id: deliveryPerson._id.toString(),
        firstName: deliveryPerson.firstName,
        lastName: deliveryPerson.lastName,
        phone: deliveryPerson.phone
      },
      zones: zones.map(zone => ({
        _id: zone._id.toString(),
        name: zone.name,
        description: zone.description,
        color: zone.color,
        center: zone.center,
        radius: zone.radius,
        deliveryFee: zone.deliveryFee,
        estimatedDeliveryTime: zone.estimatedDeliveryTime
      }))
    })
  } catch (error: any) {
    console.error('Erreur lors de la récupération des zones du livreur:', error)
    return NextResponse.json({ error: 'Erreur serveur', details: error.message }, { status: 500 })
  }
}

