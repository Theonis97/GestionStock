import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { ObjectId } from 'mongodb'
import { requireAuth } from '@/lib/auth'
import { buildOrganizationFilter, attachOrganization } from '@/lib/tenant'

// GET - Récupérer toutes les zones (ou filtrer par boutique)
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()

    // requireAuth retourne directement l'utilisateur ou lance une erreur
    const user = await requireAuth(request)

    const { searchParams } = new URL(request.url)
    const boutiqueId = searchParams.get('boutiqueId')

    let query: any = buildOrganizationFilter(user, {})
    
    // Si l'utilisateur n'est pas admin, filtrer par sa boutique
    if (user.role !== 'ADMIN' && user.boutiqueId) {
      query.boutiqueId = new ObjectId(user.boutiqueId)
    } else if (boutiqueId) {
      query.boutiqueId = new ObjectId(boutiqueId)
    }

    const zones = await mongoClient.deliveryZones
      .find(query)
      .sort({ name: 1 })
      .toArray()

    // Enrichir avec les infos de la boutique
    const enrichedZones = await Promise.all(
      zones.map(async (zone) => {
        const boutiqueFilter = buildOrganizationFilter(user, { _id: zone.boutiqueId })
        const boutique = await mongoClient.boutiques.findOne(boutiqueFilter)
        
        // Compter les livreurs assignés à cette zone
        const deliveryPersonsCount = await mongoClient.users.countDocuments({
          role: 'LIVREUR',
          deliveryZoneIds: zone._id
        })

        return {
          _id: zone._id.toString(),
          name: zone.name,
          description: zone.description,
          color: zone.color,
          boutiqueId: zone.boutiqueId.toString(),
          boutique: boutique ? {
            _id: boutique._id.toString(),
            name: boutique.name
          } : null,
          boundaries: zone.boundaries,
          center: zone.center,
          radius: zone.radius,
          isActive: zone.isActive,
          deliveryFee: zone.deliveryFee,
          estimatedDeliveryTime: zone.estimatedDeliveryTime,
          deliveryPersonsCount,
          createdAt: zone.createdAt.toISOString(),
          updatedAt: zone.updatedAt.toISOString()
        }
      })
    )

    return NextResponse.json({ zones: enrichedZones })
  } catch (error: any) {
    console.error('Erreur lors de la récupération des zones:', error)
    return NextResponse.json({ error: 'Erreur serveur', details: error.message }, { status: 500 })
  }
}

// POST - Créer une nouvelle zone
export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()

    const user = await requireAuth(request)

    // Seuls les admins et gestionnaires peuvent créer des zones
    if (!['ADMIN', 'GESTIONNAIRE_BOUTIQUE', 'GESTIONNAIRE_STOCK'].includes(user.role)) {
      return NextResponse.json({ error: 'Permission refusée' }, { status: 403 })
    }

    const body = await request.json()
    const {
      name,
      description,
      color,
      boutiqueId,
      boundaries,
      center,
      radius,
      estimatedDeliveryTime
    } = body

    // Validation
    if (!name || !boutiqueId || !center) {
      return NextResponse.json({ error: 'Données manquantes (name, boutiqueId, center requis)' }, { status: 400 })
    }

    // Vérifier que la boutique existe et appartient à l'organisation
    const boutiqueFilter = buildOrganizationFilter(user, { _id: new ObjectId(boutiqueId) })
    const boutique = await mongoClient.boutiques.findOne(boutiqueFilter)
    if (!boutique) {
      return NextResponse.json({ error: 'Boutique introuvable' }, { status: 404 })
    }

    // Vérifier les permissions pour cette boutique
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && 
        user.boutiqueId?.toString() !== boutiqueId) {
      return NextResponse.json({ error: 'Vous ne pouvez créer des zones que pour votre boutique' }, { status: 403 })
    }

    const newZone = attachOrganization(user, {
      _id: new ObjectId(),
      name,
      description: description || '',
      color: color || '#3B82F6', // Bleu par défaut
      boutiqueId: new ObjectId(boutiqueId),
      boundaries: boundaries || {
        type: 'Polygon',
        coordinates: [[]] // Sera défini via l'interface de carte
      },
      center: {
        latitude: center.latitude,
        longitude: center.longitude
      },
      radius: radius || 5, // 5km par défaut
      isActive: true,
      // deliveryFee supprimé - varie selon le prix du produit
      estimatedDeliveryTime: estimatedDeliveryTime || 30, // 30 minutes par défaut
      createdAt: new Date(),
      updatedAt: new Date()
    })

    await mongoClient.deliveryZones.insertOne(newZone)

    console.log(`✅ Zone créée: ${name} pour ${boutique.name}`)

    return NextResponse.json({
      message: 'Zone créée avec succès',
      zone: {
        _id: newZone._id.toString(),
        ...newZone,
        boutiqueId: newZone.boutiqueId.toString(),
        createdAt: newZone.createdAt.toISOString(),
        updatedAt: newZone.updatedAt.toISOString()
      }
    }, { status: 201 })
  } catch (error: any) {
    console.error('Erreur lors de la création de la zone:', error)
    return NextResponse.json({ error: 'Erreur serveur', details: error.message }, { status: 500 })
  }
}

