import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { UserRole, ReturnStatus, ReturnCondition } from '@/lib/models';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params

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

    if (user.role === 'LIVREUR' && user.id !== id) {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      )
    }

    // Récupérer les retours de produits du livreur
    const returns = await mongoClient.productReturns.find({
      deliveryPersonId: new ObjectId(id)
    }).sort({ createdAt: -1 }).toArray()

    // Enrichir les données avec les informations des produits et processeurs
    const enrichedReturns = await Promise.all(
      returns.map(async (returnItem) => {
        const [warehouseProduct, processedBy] = await Promise.all([
          mongoClient.warehouseProducts.findOne({ _id: returnItem.warehouseProductId }),
          returnItem.processedById ? mongoClient.users.findOne({ _id: returnItem.processedById }) : null
        ])

        return {
          _id: returnItem._id.toString(),
          quantity: returnItem.quantity,
          condition: returnItem.condition,
          reason: returnItem.reason,
          notes: returnItem.notes,
          status: returnItem.status,
          createdAt: returnItem.createdAt,
          updatedAt: returnItem.updatedAt,
          warehouseProduct: warehouseProduct ? {
            _id: warehouseProduct._id.toString(),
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

    return NextResponse.json(enrichedReturns)

  } catch (error: any) {
    console.error('Erreur lors de la récupération des retours de produits:', error)
    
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
    const { warehouseProductId, quantity, condition, reason, notes } = body

    // Validation
    if (!warehouseProductId || !quantity || !condition || !reason) {
      return NextResponse.json(
        { error: 'Tous les champs sont requis (warehouseProductId, quantity, condition, reason)' },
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

    // Vérifier que le livreur a ce produit en stock
    const stock = await mongoClient.deliveryPersonStocks.findOne({ 
      deliveryPersonId: new ObjectId(id),
      warehouseProductId: new ObjectId(warehouseProductId)
    })

    if (!stock || stock.quantity < quantity) {
      return NextResponse.json(
        { error: 'Stock insuffisant pour ce retour' },
        { status: 400 }
      )
    }

    // Créer le retour de produit
    const returnData = {
      _id: new ObjectId(),
      deliveryPersonId: new ObjectId(id),
      warehouseProductId: new ObjectId(warehouseProductId),
      quantity: quantity,
      condition: condition as ReturnCondition,
      reason: reason,
      notes: notes || null,
      status: ReturnStatus.PENDING,
      processedById: undefined,
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const result = await mongoClient.productReturns.insertOne(returnData)

    return NextResponse.json({
      message: 'Retour de produit créé avec succès',
      return: {
        _id: result.insertedId.toString(),
        deliveryPersonId: returnData.deliveryPersonId.toString(),
        warehouseProductId: returnData.warehouseProductId.toString(),
        quantity: returnData.quantity,
        condition: returnData.condition,
        reason: returnData.reason,
        notes: returnData.notes,
        status: returnData.status,
        createdAt: returnData.createdAt,
        updatedAt: returnData.updatedAt
      }
    }, { status: 201 })

  } catch (error: any) {
    console.error('Erreur lors de la création du retour de produit:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: error.message || 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}