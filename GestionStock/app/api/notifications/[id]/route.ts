import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { NotificationStatus } from '@/lib/models';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    const body = await request.json()
    const { status } = body

    if (!status) {
      return NextResponse.json(
        { error: 'Statut requis' },
        { status: 400 }
      )
    }

    // Vérifier que la notification existe
    const existingNotification = await mongoClient.notifications.findOne({ _id: new ObjectId(id) })

    if (!existingNotification) {
      return NextResponse.json(
        { error: 'Notification non trouvée' },
        { status: 404 }
      )
    }

    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' || user.role === 'LIVREUR') {
      // Les gestionnaires de boutique et livreurs ne peuvent modifier que leurs propres notifications
      if (existingNotification.recipientId.toString() !== user.id) {
        return NextResponse.json(
          { error: 'Accès non autorisé à cette notification' },
          { status: 403 }
        )
      }
    }

    // Mettre à jour le statut de la notification
    await mongoClient.notifications.updateOne(
      { _id: new ObjectId(id) },
      { 
        $set: { 
          status: status as NotificationStatus,
          updatedAt: new Date()
        } 
      }
    )

    // Récupérer la notification mise à jour avec les informations de l'expéditeur
    const updatedNotification = await mongoClient.notifications.findOne({ _id: new ObjectId(id) })

    if (!updatedNotification) {
      return NextResponse.json(
        { error: 'Erreur lors de la mise à jour de la notification' },
        { status: 500 }
      )
    }

    // Enrichir avec les informations de l'expéditeur
    let sender = null
    if (updatedNotification.senderId) {
      sender = await mongoClient.users.findOne({ _id: updatedNotification.senderId })
    }

    const notification = {
      _id: updatedNotification._id.toString(),
      type: updatedNotification.type,
      title: updatedNotification.title,
      message: updatedNotification.message,
      status: updatedNotification.status,
      recipientId: updatedNotification.recipientId.toString(),
      senderId: updatedNotification.senderId?.toString() || null,
      relatedEntityId: updatedNotification.relatedEntityId?.toString() || null,
      relatedEntityType: updatedNotification.relatedEntityType,
      createdAt: updatedNotification.createdAt,
      updatedAt: updatedNotification.updatedAt,
      sender: sender ? {
        firstName: sender.firstName,
        lastName: sender.lastName,
        role: sender.role
      } : null
    }

    return NextResponse.json({
      message: 'Notification mise à jour avec succès',
      notification
    })

  } catch (error: any) {
    console.error('Erreur lors de la mise à jour de la notification:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: error.message || 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params

    // Vérifier que la notification existe
    const existingNotification = await mongoClient.notifications.findOne({ _id: new ObjectId(id) })

    if (!existingNotification) {
      return NextResponse.json(
        { error: 'Notification non trouvée' },
        { status: 404 }
      )
    }

    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' || user.role === 'LIVREUR') {
      // Les gestionnaires de boutique et livreurs ne peuvent supprimer que leurs propres notifications
      if (existingNotification.recipientId.toString() !== user.id) {
        return NextResponse.json(
          { error: 'Accès non autorisé à cette notification' },
          { status: 403 }
        )
      }
    }

    // Supprimer la notification
    await mongoClient.notifications.deleteOne({ _id: new ObjectId(id) })

    return NextResponse.json({
      message: 'Notification supprimée avec succès'
    })

  } catch (error: any) {
    console.error('Erreur lors de la suppression de la notification:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: error.message || 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}