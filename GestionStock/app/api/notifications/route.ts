import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { NotificationType, NotificationStatus } from '@/lib/models';
import { buildOrganizationFilter, attachOrganization } from '@/lib/tenant';

export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const status = searchParams.get('status') // UNREAD, READ, ARCHIVED

    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' || user.role === 'LIVREUR') {
      // Les gestionnaires de boutique et livreurs ne peuvent voir que leurs propres notifications
      if (!userId || userId !== user.id) {
        return NextResponse.json(
          { error: 'Accès non autorisé' },
          { status: 403 }
        )
      }
    } else if (user.role === 'ADMIN' || user.role === 'GESTIONNAIRE_STOCK') {
      // Les admins et gestionnaires de stock peuvent voir toutes les notifications
      if (!userId) {
        return NextResponse.json(
          { error: 'ID utilisateur requis' },
          { status: 400 }
        )
      }
    }

    // Construire les conditions de filtrage
    const filter: any = buildOrganizationFilter(user)
    
    if (userId) {
      filter.recipientId = new ObjectId(userId)
    }

    if (status) {
      filter.status = status
    }

    const notifications = await mongoClient.notifications.find(filter).sort({ createdAt: -1 }).toArray()

    // Enrichir les données avec les informations de l'expéditeur
    const enrichedNotifications = await Promise.all(
      notifications.map(async (notification) => {
        let sender = null
        if (notification.senderId) {
          const senderFilter = buildOrganizationFilter(user, { _id: notification.senderId })
          sender = await mongoClient.users.findOne(senderFilter)
        }

        return {
          _id: notification._id.toString(),
          type: notification.type,
          title: notification.title,
          message: notification.message,
          status: notification.status,
          recipientId: notification.recipientId.toString(),
          senderId: notification.senderId?.toString() || null,
          relatedEntityId: notification.relatedEntityId?.toString() || null,
          relatedEntityType: notification.relatedEntityType,
          createdAt: notification.createdAt,
          updatedAt: notification.updatedAt,
          sender: sender ? {
            firstName: sender.firstName,
            lastName: sender.lastName,
            role: sender.role
          } : null
        }
      })
    )

    return NextResponse.json(enrichedNotifications)

  } catch (error: any) {
    console.error('Erreur lors de la récupération des notifications:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: error.message || 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const body = await request.json()
    const { 
      type, 
      title, 
      message, 
      recipientId, 
      senderId, 
      relatedEntityId, 
      relatedEntityType 
    } = body

    // Validation
    if (!type || !title || !message || !recipientId) {
      return NextResponse.json(
        { error: 'Tous les champs obligatoires doivent être remplis' },
        { status: 400 }
      )
    }

    // Vérifier les permissions - seuls les admins et gestionnaires de stock peuvent créer des notifications
    if (user.role !== 'ADMIN' && user.role !== 'GESTIONNAIRE_STOCK') {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      )
    }

    // Créer la notification
    const notificationData = attachOrganization(user, {
      _id: new ObjectId(),
      type: type as NotificationType,
      title,
      message,
      recipientId: new ObjectId(recipientId),
      senderId: senderId ? new ObjectId(senderId) : undefined,
      relatedEntityId: relatedEntityId ? new ObjectId(relatedEntityId) : undefined,
      relatedEntityType: relatedEntityType || null,
      status: NotificationStatus.UNREAD,
      createdAt: new Date(),
      updatedAt: new Date()
    })

    const result = await mongoClient.notifications.insertOne(notificationData)

    // Enrichir avec les informations de l'expéditeur
    let sender = null
    if (notificationData.senderId) {
      const senderFilter = buildOrganizationFilter(user, { _id: notificationData.senderId })
      sender = await mongoClient.users.findOne(senderFilter)
    }

    const notification = {
      _id: result.insertedId.toString(),
      type: notificationData.type,
      title: notificationData.title,
      message: notificationData.message,
      status: notificationData.status,
      recipientId: notificationData.recipientId.toString(),
      senderId: notificationData.senderId?.toString() || null,
      relatedEntityId: notificationData.relatedEntityId?.toString() || null,
      relatedEntityType: notificationData.relatedEntityType,
      createdAt: notificationData.createdAt,
      updatedAt: notificationData.updatedAt,
      sender: sender ? {
        firstName: sender.firstName,
        lastName: sender.lastName,
        role: sender.role
      } : null
    }

    return NextResponse.json({
      message: 'Notification créée avec succès',
      notification
    }, { status: 201 })

  } catch (error: any) {
    console.error('Erreur lors de la création de la notification:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: error.message || 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}