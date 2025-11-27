import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { UserRole, ReplenishmentStatus, NotificationType, NotificationStatus } from '@/lib/models';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params

    // Vérifier que l'utilisateur existe et est un livreur
    const deliveryPerson = await mongoClient.users.findOne({
      _id: new ObjectId(id)
    })

    if (!deliveryPerson) {
      return NextResponse.json(
        { error: 'Livreur non trouvé' },
        { status: 404 }
      )
    }

    if (deliveryPerson.role !== UserRole.LIVREUR) {
      return NextResponse.json(
        { error: 'Utilisateur non autorisé' },
        { status: 403 }
      )
    }

    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && user.boutiqueId !== deliveryPerson.boutiqueId?.toString()) {
      return NextResponse.json(
        { error: 'Accès non autorisé à ce livreur' },
        { status: 403 }
      )
    }

    if (user.role === 'LIVREUR' && user.id !== id && user.id !== deliveryPerson._id.toString()) {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      )
    }

    // Récupérer les demandes de réapprovisionnement du livreur
    const requests = await mongoClient.replenishmentRequests.find({
      deliveryPersonId: new ObjectId(id)
    }).sort({ createdAt: -1 }).toArray()

    // Enrichir les données avec les informations des produits et processeurs
    const enrichedRequests = await Promise.all(
      requests.map(async (request) => {
        const [warehouseProduct, processedBy] = await Promise.all([
          mongoClient.warehouseProducts.findOne({ _id: request.warehouseProductId }),
          request.processedById ? mongoClient.users.findOne({ _id: request.processedById }) : null
        ])

        return {
          _id: request._id.toString(),
          id: request._id.toString(), // Alias pour compatibilité
          quantity: request.quantity,
          reason: request.reason,
          notes: request.notes,
          status: request.status,
          createdAt: request.createdAt.toISOString(),
          updatedAt: request.updatedAt.toISOString(),
          warehouseProduct: warehouseProduct ? {
            _id: warehouseProduct._id.toString(),
            id: warehouseProduct._id.toString(), // Alias pour compatibilité
            name: warehouseProduct.name,
            unit: warehouseProduct.unit,
            imageUrl: warehouseProduct.imageUrl
          } : null,
          processedBy: processedBy ? {
            firstName: processedBy.firstName,
            lastName: processedBy.lastName
          } : null
        }
      })
    )

    return NextResponse.json(enrichedRequests)

  } catch (error: any) {
    console.error('Erreur lors de la récupération des demandes de réapprovisionnement:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: error.message || 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    const body = await request.json()
    const { warehouseProductId, quantity, reason, notes } = body

    // Validation
    if (!warehouseProductId || !quantity || !reason) {
      return NextResponse.json(
        { error: 'Tous les champs sont requis (warehouseProductId, quantity, reason)' },
        { status: 400 }
      )
    }

    // Vérifier que l'utilisateur existe et est un livreur
    const deliveryPerson = await mongoClient.users.findOne({ _id: new ObjectId(id) })

    if (!deliveryPerson) {
      return NextResponse.json(
        { error: 'Livreur non trouvé' },
        { status: 404 }
      )
    }

    if (deliveryPerson.role !== UserRole.LIVREUR) {
      return NextResponse.json(
        { error: 'Utilisateur non autorisé' },
        { status: 403 }
      )
    }

    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && user.boutiqueId !== deliveryPerson.boutiqueId?.toString()) {
      return NextResponse.json(
        { error: 'Accès non autorisé à ce livreur' },
        { status: 403 }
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
    const replenishmentData = {
      _id: new ObjectId(),
      deliveryPersonId: new ObjectId(id),
      warehouseProductId: new ObjectId(warehouseProductId),
      quantity: quantity,
      reason: reason,
      notes: notes || null,
      status: ReplenishmentStatus.PENDING,
      processedById: undefined,
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const result = await mongoClient.replenishmentRequests.insertOne(replenishmentData)

    // Créer une notification pour la gestionnaire de boutique
    if (deliveryPerson.boutiqueId) {
      const boutiqueManager = await mongoClient.users.findOne({ 
        boutiqueId: new ObjectId(deliveryPerson.boutiqueId),
        role: UserRole.GESTIONNAIRE_BOUTIQUE
      })

      if (boutiqueManager) {
        const notificationData = {
          _id: new ObjectId(),
          type: NotificationType.REPLENISHMENT_REQUEST,
          title: 'Nouvelle demande de réapprovisionnement',
          message: `${deliveryPerson.firstName} ${deliveryPerson.lastName} demande ${quantity} ${product.unit} de ${product.name}`,
          recipientId: boutiqueManager._id,
          senderId: new ObjectId(id),
          relatedEntityId: result.insertedId,
          relatedEntityType: 'ReplenishmentRequest',
          status: NotificationStatus.UNREAD,
          createdAt: new Date(),
          updatedAt: new Date()
        }

        await mongoClient.notifications.insertOne(notificationData)
      }
    }

    return NextResponse.json({
      message: 'Demande de réapprovisionnement créée avec succès',
      request: {
        _id: result.insertedId.toString(),
        deliveryPersonId: replenishmentData.deliveryPersonId.toString(),
        warehouseProductId: replenishmentData.warehouseProductId.toString(),
        quantity: replenishmentData.quantity,
        reason: replenishmentData.reason,
        notes: replenishmentData.notes,
        status: replenishmentData.status,
        createdAt: replenishmentData.createdAt,
        updatedAt: replenishmentData.updatedAt
      }
    }, { status: 201 })

  } catch (error: any) {
    console.error('Erreur lors de la création de la demande de réapprovisionnement:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: error.message || 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}