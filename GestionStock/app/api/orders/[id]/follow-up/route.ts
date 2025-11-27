import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    const body = await request.json()
    const { message, followUpType } = body

    // Vérifier les permissions - seuls les admins et gestionnaires peuvent envoyer des relances
    if (user.role !== 'ADMIN' && user.role !== 'GESTIONNAIRE_STOCK' && user.role !== 'GESTIONNAIRE_BOUTIQUE') {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      )
    }

    const order = await mongoClient.orders.findOne({ _id: new ObjectId(id) })

    if (!order) {
      return NextResponse.json(
        { error: 'Commande non trouvée' },
        { status: 404 }
      )
    }

    // Vérifier les permissions pour les gestionnaires de boutique
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && user.boutiqueId !== order.boutiqueId?.toString()) {
      return NextResponse.json(
        { error: 'Accès non autorisé à cette commande' },
        { status: 403 }
      )
    }

    // Récupérer les informations du client
    const client = await mongoClient.clients.findOne({ _id: order.clientId })

    if (!client) {
      return NextResponse.json(
        { error: 'Client non trouvé' },
        { status: 404 }
      )
    }

    // Ici, on simule l'envoi de la relance
    // Dans une vraie implémentation, on intégrerait avec WhatsApp, SMS, email, etc.
    
    const followUpData = {
      orderId: id,
      clientId: order.clientId.toString(),
      clientName: `${client.firstName} ${client.lastName}`,
      clientPhone: client.phone,
      clientEmail: client.email,
      orderNumber: order.orderNumber,
      status: order.status,
      message: message || getDefaultFollowUpMessage(order.status, followUpType),
      followUpType: followUpType || 'GENERAL',
      sentAt: new Date(),
      sentBy: user.id
    }

    // Log de la relance (dans une vraie implémentation, on sauvegarderait en base)
    console.log('Relance client envoyée:', followUpData)

    // Mettre à jour l'historique de la commande
    const historyData = {
      _id: new ObjectId(),
      orderId: new ObjectId(id),
      status: order.status,
      notes: `Relance client envoyée: ${followUpType || 'GENERAL'} - ${message || 'Message automatique'}`,
      changedBy: user.id,
      createdAt: new Date(),
      updatedAt: new Date()
    }

    await mongoClient.orderStatusHistories.insertOne(historyData)

    return NextResponse.json({
      message: 'Relance client envoyée avec succès',
      followUpData: {
        orderId: followUpData.orderId,
        clientName: followUpData.clientName,
        clientPhone: followUpData.clientPhone,
        orderNumber: followUpData.orderNumber,
        message: followUpData.message,
        followUpType: followUpData.followUpType,
        sentAt: followUpData.sentAt
      }
    })
  } catch (error: any) {
    console.error('Erreur lors de l\'envoi de la relance:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de l\'envoi de la relance' },
      { status: 500 }
    )
  }
}

function getDefaultFollowUpMessage(status: string, followUpType: string): string {
  switch (followUpType) {
    case 'CONFIRMATION':
      return 'Bonjour, nous confirmons votre commande. Elle sera préparée sous peu.'
    case 'READY':
      return 'Votre commande est prête ! Elle sera livrée dans les plus brefs délais.'
    case 'DELAYED':
      return 'Nous nous excusons pour le retard. Votre commande sera livrée très prochainement.'
    case 'DELIVERY':
      return 'Votre livreur est en route. Vous devriez recevoir votre commande dans quelques minutes.'
    case 'PAYMENT':
      return 'Merci pour votre commande ! N\'oubliez pas de régler le montant de X FCFA.'
    default:
      return 'Merci pour votre commande. Nous vous tiendrons informé de son statut.'
  }
}