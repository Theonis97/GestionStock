import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { UserRole, ReplenishmentStatus } from '@/lib/models';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    const body = await request.json()
    const { productId, quantity, notes, source, boutiqueId } = body

    // Validation
    if (!productId || !quantity || quantity <= 0) {
      return NextResponse.json(
        { error: 'Produit et quantité sont requis' },
        { status: 400 }
      )
    }

    // Vérifier que le livreur existe
    const deliveryPerson = await mongoClient.users.findOne({
      _id: new ObjectId(id)
    })

    if (!deliveryPerson || deliveryPerson.role !== UserRole.LIVREUR) {
      return NextResponse.json(
        { error: 'Livreur non trouvé' },
        { status: 404 }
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
    const product = await mongoClient.warehouseProducts.findOne({ _id: new ObjectId(productId) })

    if (!product) {
      return NextResponse.json(
        { error: 'Produit non trouvé' },
        { status: 404 }
      )
    }

    // Gérer la source du réapprovisionnement
    if (source === 'BOUTIQUE' && boutiqueId) {
      const boutiqueStock = await mongoClient.stockItems.findOne({
        boutiqueId: new ObjectId(boutiqueId),
        warehouseProductId: new ObjectId(productId)
      })

      if (!boutiqueStock || boutiqueStock.quantity < quantity) {
        return NextResponse.json(
          { error: 'Stock insuffisant dans la boutique' },
          { status: 400 }
        )
      }

      // Réduire le stock de la boutique
      await mongoClient.stockItems.updateOne(
        { _id: boutiqueStock._id },
        { $inc: { quantity: -quantity } }
      )
    } else if (source === 'WAREHOUSE') {
      if (product.currentStock < quantity) {
        return NextResponse.json(
          { error: 'Stock insuffisant dans le grand dépôt' },
          { status: 400 }
        )
      }

      // Réduire le stock du grand dépôt
      await mongoClient.warehouseProducts.updateOne(
        { _id: new ObjectId(productId) },
        { $inc: { currentStock: -quantity } }
      )
    } else {
      return NextResponse.json(
        { error: 'Source de réapprovisionnement invalide ou manquante' },
        { status: 400 }
      )
    }

    // Vérifier si le livreur a déjà ce produit
    const existingStock = await mongoClient.deliveryPersonStocks.findOne({
      deliveryPersonId: new ObjectId(id),
      warehouseProductId: new ObjectId(productId)
    })

    if (existingStock) {
      // Ajouter à l'existant
      await mongoClient.deliveryPersonStocks.updateOne(
        { _id: existingStock._id },
        { $inc: { quantity: quantity } }
      )
    } else {
      // Créer un nouveau stock
      const stockData = {
        _id: new ObjectId(),
        deliveryPersonId: new ObjectId(id),
        warehouseProductId: new ObjectId(productId),
        quantity: quantity,
        reservedQuantity: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      }

      await mongoClient.deliveryPersonStocks.insertOne(stockData)
    }

    // Récupérer les informations de la boutique pour le message
    let boutiqueName = 'Grand Dépôt'
    if (source === 'BOUTIQUE' && deliveryPerson.boutiqueId) {
      const boutique = await mongoClient.boutiques.findOne({ _id: deliveryPerson.boutiqueId })
      boutiqueName = boutique?.name || 'Boutique'
    }

    // Créer un historique de réapprovisionnement
    const replenishmentData = {
      _id: new ObjectId(),
      deliveryPersonId: new ObjectId(id),
      warehouseProductId: new ObjectId(productId),
      quantity: quantity,
      reason: `Réapprovisionnement livreur: ${deliveryPerson.firstName} ${deliveryPerson.lastName} depuis ${boutiqueName}`,
      status: ReplenishmentStatus.PROCESSED,
      processedById: new ObjectId(user.id),
      createdAt: new Date(),
      updatedAt: new Date()
    }

    await mongoClient.replenishmentRequests.insertOne(replenishmentData)

    return NextResponse.json({ 
      message: 'Livreur réapprovisionné avec succès' 
    }, { status: 200 })

  } catch (error: any) {
    console.error('Erreur lors du réapprovisionnement du livreur:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: error.message || 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}