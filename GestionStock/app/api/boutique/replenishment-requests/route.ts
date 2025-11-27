import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';

export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)

    const body = await request.json()
    const { boutiqueId, warehouseProductId, quantity, reason, notes } = body

    // Déterminer la boutique selon le rôle de l'utilisateur
    let targetBoutiqueId = boutiqueId

    if (user.role === 'GESTIONNAIRE_BOUTIQUE') {
      // Si c'est une gestionnaire de boutique, utiliser sa boutique
      if (!user.boutiqueId) {
        return NextResponse.json({ error: 'Aucune boutique associée' }, { status: 400 })
      }
      targetBoutiqueId = user.boutiqueId
    } else if (user.role === 'ADMIN' || user.role === 'GESTIONNAIRE_STOCK') {
      // Si c'est un admin ou gestionnaire de stock, boutiqueId est requis
      if (!boutiqueId) {
        return NextResponse.json(
          { error: 'boutiqueId requis pour ce rôle' },
          { status: 400 }
        )
      }
    } else {
      return NextResponse.json({ error: 'Rôle non autorisé' }, { status: 403 })
    }

    // Validation des autres champs
    if (!warehouseProductId || !quantity || !reason) {
      return NextResponse.json(
        { error: 'Tous les champs sont requis (warehouseProductId, quantity, reason)' },
        { status: 400 }
      )
    }

    // Vérifier que la boutique existe
    const boutique = await mongoClient.boutiques.findOne({ _id: new ObjectId(targetBoutiqueId) })

    if (!boutique) {
      return NextResponse.json(
        { error: 'Boutique non trouvée' },
        { status: 404 }
      )
    }

    // Vérifier que le produit existe
    const product = await mongoClient.warehouseProducts.findOne({ _id: new ObjectId(warehouseProductId) })

    if (!product) {
      return NextResponse.json(
        { error: 'Produit non trouvé' },
        { status: 404 }
      )
    }

    // Créer la demande de réapprovisionnement
    const replenishmentRequestData = {
      _id: new ObjectId(),
      deliveryPersonId: new ObjectId(user.id), // Utiliser deliveryPersonId comme dans l'interface
      warehouseProductId: new ObjectId(warehouseProductId),
      quantity: parseInt(quantity),
      reason: reason || `Demande de réapprovisionnement de la boutique ${boutique.name}`,
      notes: notes || null,
      status: 'PENDING' as any,
      processedById: undefined,
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const result = await mongoClient.replenishmentRequests.insertOne(replenishmentRequestData)

    // Créer des notifications pour l'admin et le gestionnaire de stock
    const [admin, stockManager] = await Promise.all([
      mongoClient.users.findOne({ role: 'ADMIN' as any }),
      mongoClient.users.findOne({ role: 'GESTIONNAIRE_STOCK' as any })
    ])

    // Notification pour l'admin
    if (admin) {
      const adminNotification = {
        _id: new ObjectId(),
        type: 'REPLENISHMENT_REQUEST' as any,
        title: 'Demande de réapprovisionnement boutique',
        message: `La boutique ${boutique.name} demande ${quantity} ${product.unit || 'unités'} de ${product.name}`,
        recipientId: admin._id,
        senderId: new ObjectId(user.id),
        relatedEntityId: result.insertedId,
        relatedEntityType: 'ReplenishmentRequest',
        status: 'UNREAD' as any,
        isRead: false,
        createdAt: new Date(),
        updatedAt: new Date()
      }
      await mongoClient.notifications.insertOne(adminNotification)
    }

    // Notification pour le gestionnaire de stock
    if (stockManager) {
      const stockManagerNotification = {
        _id: new ObjectId(),
        type: 'REPLENISHMENT_REQUEST' as any,
        title: 'Demande de réapprovisionnement boutique',
        message: `La boutique ${boutique.name} demande ${quantity} ${product.unit || 'unités'} de ${product.name}`,
        recipientId: stockManager._id,
        senderId: new ObjectId(user.id),
        relatedEntityId: result.insertedId,
        relatedEntityType: 'ReplenishmentRequest',
        status: 'UNREAD' as any,
        isRead: false,
        createdAt: new Date(),
        updatedAt: new Date()
      }
      await mongoClient.notifications.insertOne(stockManagerNotification)
    }

    return NextResponse.json({
      message: 'Demande de réapprovisionnement créée avec succès',
      request: {
        ...replenishmentRequestData,
        _id: result.insertedId.toString()
      }
    }, { status: 201 })

  } catch (error: any) {
    console.error('Erreur lors de la création de la demande:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: error.message || 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const boutiqueId = searchParams.get('boutiqueId')

    let filter: any = {}

    // Filtrer selon le rôle de l'utilisateur
    if (user.role === 'GESTIONNAIRE_BOUTIQUE') {
      if (!user.boutiqueId) {
        return NextResponse.json({ error: 'Aucune boutique associée' }, { status: 400 })
      }
      filter.boutiqueId = new ObjectId(user.boutiqueId)
    } else if (user.role === 'ADMIN' || user.role === 'GESTIONNAIRE_STOCK') {
      // Pour admin et gestionnaire de stock, ils peuvent voir toutes les demandes
      if (boutiqueId) {
        filter.boutiqueId = new ObjectId(boutiqueId)
      }
    } else {
      return NextResponse.json({ error: 'Rôle non autorisé' }, { status: 403 })
    }

    if (status) {
      filter.status = status
    }

    const requests = await mongoClient.replenishmentRequests.find(filter).sort({ createdAt: -1 }).toArray()

    // Enrichir les données avec les informations des produits et utilisateurs
    const enrichedRequests = await Promise.all(
      requests.map(async (request) => {
        const [product, requester] = await Promise.all([
          mongoClient.warehouseProducts.findOne({ _id: request.warehouseProductId }),
          mongoClient.users.findOne({ _id: request.deliveryPersonId })
        ])

        return {
          _id: request._id.toString(),
          quantity: request.quantity,
          reason: request.reason,
          notes: request.notes,
          status: request.status,
          createdAt: request.createdAt,
          updatedAt: request.updatedAt,
          product: product ? {
            _id: product._id.toString(),
            name: product.name,
            unit: product.unit
          } : null,
          requester: requester ? {
            _id: requester._id.toString(),
            firstName: requester.firstName,
            lastName: requester.lastName
          } : null
        }
      })
    )

    return NextResponse.json(enrichedRequests)

  } catch (error: any) {
    console.error('Erreur lors de la récupération des demandes:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: error.message || 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}