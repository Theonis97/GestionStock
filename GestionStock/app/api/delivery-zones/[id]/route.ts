import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { ObjectId } from 'mongodb'
import { requireAuth } from '@/lib/auth'
import { buildOrganizationFilter } from '@/lib/tenant'

// GET - Récupérer une zone spécifique
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await mongoClient.connect()

    const user = await requireAuth(request)

    const zoneFilter = buildOrganizationFilter(user, { _id: new ObjectId(params.id) })
    const zone = await mongoClient.deliveryZones.findOne(zoneFilter)
    if (!zone) {
      return NextResponse.json({ error: 'Zone introuvable' }, { status: 404 })
    }

    // Vérifier les permissions
    if (user.role !== 'ADMIN' && user.role !== 'GESTIONNAIRE_STOCK' &&
        user.boutiqueId?.toString() !== zone.boutiqueId.toString()) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
    }

    // Enrichir avec les infos
    const boutiqueFilter = buildOrganizationFilter(user, { _id: zone.boutiqueId })
    const boutique = await mongoClient.boutiques.findOne(boutiqueFilter)
    
    // Récupérer les livreurs assignés (de l'organisation)
    const deliveryPersonsFilter = buildOrganizationFilter(user, {
      role: 'LIVREUR',
      deliveryZoneIds: zone._id
    })
    const deliveryPersons = await mongoClient.users.find(deliveryPersonsFilter).toArray()

    return NextResponse.json({
      zone: {
        _id: zone._id.toString(),
        name: zone.name,
        description: zone.description,
        color: zone.color,
        boutiqueId: zone.boutiqueId.toString(),
        boutique: boutique ? {
          _id: boutique._id.toString(),
          name: boutique.name,
          address: boutique.address
        } : null,
        boundaries: zone.boundaries,
        center: zone.center,
        radius: zone.radius,
        isActive: zone.isActive,
        deliveryFee: zone.deliveryFee,
        estimatedDeliveryTime: zone.estimatedDeliveryTime,
        deliveryPersons: deliveryPersons.map(dp => ({
          _id: dp._id.toString(),
          firstName: dp.firstName,
          lastName: dp.lastName,
          phone: dp.phone
        })),
        createdAt: zone.createdAt.toISOString(),
        updatedAt: zone.updatedAt.toISOString()
      }
    })
  } catch (error: any) {
    console.error('Erreur lors de la récupération de la zone:', error)
    return NextResponse.json({ error: 'Erreur serveur', details: error.message }, { status: 500 })
  }
}

// PUT - Mettre à jour une zone
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await mongoClient.connect()

    const user = await requireAuth(request)

    const zoneFilter = buildOrganizationFilter(user, { _id: new ObjectId(params.id) })
    const zone = await mongoClient.deliveryZones.findOne(zoneFilter)
    if (!zone) {
      return NextResponse.json({ error: 'Zone introuvable' }, { status: 404 })
    }

    // Vérifier les permissions
    if (!['ADMIN', 'GESTIONNAIRE_BOUTIQUE', 'GESTIONNAIRE_STOCK'].includes(user.role)) {
      return NextResponse.json({ error: 'Permission refusée' }, { status: 403 })
    }

    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && 
        user.boutiqueId?.toString() !== zone.boutiqueId.toString()) {
      return NextResponse.json({ error: 'Vous ne pouvez modifier que les zones de votre boutique' }, { status: 403 })
    }

    const body = await request.json()
    const {
      name,
      description,
      color,
      boundaries,
      center,
      radius,
      deliveryFee,
      estimatedDeliveryTime,
      isActive
    } = body

    const updateData: any = {
      updatedAt: new Date()
    }

    if (name !== undefined) updateData.name = name
    if (description !== undefined) updateData.description = description
    if (color !== undefined) updateData.color = color
    if (boundaries !== undefined) updateData.boundaries = boundaries
    if (center !== undefined) updateData.center = center
    if (radius !== undefined) updateData.radius = radius
    if (deliveryFee !== undefined) updateData.deliveryFee = deliveryFee
    if (estimatedDeliveryTime !== undefined) updateData.estimatedDeliveryTime = estimatedDeliveryTime
    if (isActive !== undefined) updateData.isActive = isActive

    await mongoClient.deliveryZones.updateOne(
      { _id: new ObjectId(params.id) },
      { $set: updateData }
    )

    const updatedZoneFilter = buildOrganizationFilter(user, { _id: new ObjectId(params.id) })
    const updatedZone = await mongoClient.deliveryZones.findOne(updatedZoneFilter)

    console.log(`✅ Zone mise à jour: ${updatedZone?.name}`)

    return NextResponse.json({
      message: 'Zone mise à jour avec succès',
      zone: {
        _id: updatedZone!._id.toString(),
        name: updatedZone!.name,
        description: updatedZone!.description,
        color: updatedZone!.color,
        boutiqueId: updatedZone!.boutiqueId.toString(),
        boundaries: updatedZone!.boundaries,
        center: updatedZone!.center,
        radius: updatedZone!.radius,
        isActive: updatedZone!.isActive,
        deliveryFee: updatedZone!.deliveryFee,
        estimatedDeliveryTime: updatedZone!.estimatedDeliveryTime,
        createdAt: updatedZone!.createdAt.toISOString(),
        updatedAt: updatedZone!.updatedAt.toISOString()
      }
    })
  } catch (error: any) {
    console.error('Erreur lors de la mise à jour de la zone:', error)
    return NextResponse.json({ error: 'Erreur serveur', details: error.message }, { status: 500 })
  }
}

// DELETE - Supprimer une zone
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await mongoClient.connect()

    const user = await requireAuth(request)

    const zoneFilter = buildOrganizationFilter(user, { _id: new ObjectId(params.id) })
    const zone = await mongoClient.deliveryZones.findOne(zoneFilter)
    if (!zone) {
      return NextResponse.json({ error: 'Zone introuvable' }, { status: 404 })
    }

    // Vérifier les permissions
    if (!['ADMIN', 'GESTIONNAIRE_BOUTIQUE', 'GESTIONNAIRE_STOCK'].includes(user.role)) {
      return NextResponse.json({ error: 'Permission refusée' }, { status: 403 })
    }

    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && 
        user.boutiqueId?.toString() !== zone.boutiqueId.toString()) {
      return NextResponse.json({ error: 'Vous ne pouvez supprimer que les zones de votre boutique' }, { status: 403 })
    }

    // Retirer la zone des livreurs assignés
    await mongoClient.users.updateMany(
      { deliveryZoneIds: zone._id },
      { $pull: { deliveryZoneIds: zone._id } }
    )

    // Supprimer la zone
    await mongoClient.deliveryZones.deleteOne({ _id: new ObjectId(params.id) })

    console.log(`✅ Zone supprimée: ${zone.name}`)

    return NextResponse.json({ message: 'Zone supprimée avec succès' })
  } catch (error: any) {
    console.error('Erreur lors de la suppression de la zone:', error)
    return NextResponse.json({ error: 'Erreur serveur', details: error.message }, { status: 500 })
  }
}

