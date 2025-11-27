import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { DeliveryStatus, UserRole } from '@/lib/models';

// GET /api/deliveries - Récupérer toutes les livraisons
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const boutiqueId = searchParams.get('boutiqueId')
    const deliveryPersonId = searchParams.get('deliveryPersonId')
    const status = searchParams.get('status')

    console.log('📦 Récupération des livraisons:', { boutiqueId, deliveryPersonId, status })

    // Construire le filtre selon les permissions et les paramètres
    const filter: any = {}
    
    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE') {
      // Les gestionnaires de boutique ne voient que les livraisons de leur boutique
      if (!user.boutiqueId) {
        return NextResponse.json({ error: 'Aucune boutique associée' }, { status: 400 })
      }
      filter.boutiqueId = new ObjectId(user.boutiqueId)
    } else if (user.role === 'LIVREUR') {
      // Les livreurs ne voient que leurs propres livraisons
      filter.deliveryPersonId = new ObjectId(user.id)
    }
    
    // Appliquer les filtres supplémentaires
    if (boutiqueId && (user.role === 'ADMIN' || user.role === 'GESTIONNAIRE_STOCK')) {
      filter.boutiqueId = new ObjectId(boutiqueId)
    }
    if (deliveryPersonId && (user.role === 'ADMIN' || user.role === 'GESTIONNAIRE_STOCK')) {
      filter.deliveryPersonId = new ObjectId(deliveryPersonId)
    }
    if (status) {
      filter.status = status
    }

    const deliveries = await mongoClient.deliveries.find(filter).sort({ createdAt: -1 }).toArray()

    // Enrichir les données avec les informations des boutiques, livreurs et produits
    const enrichedDeliveries = await Promise.all(
      deliveries.map(async (delivery) => {
        const [boutique, deliveryPerson, items] = await Promise.all([
          delivery.boutiqueId ? mongoClient.boutiques.findOne({ _id: delivery.boutiqueId }) : null,
          delivery.deliveryPersonId ? mongoClient.users.findOne({ _id: delivery.deliveryPersonId }) : null,
          mongoClient.deliveryItems.find({ deliveryId: delivery._id }).toArray()
        ])

        // Enrichir les items avec les informations des produits
        const enrichedItems = await Promise.all(
          items.map(async (item) => {
            const [warehouseProduct, category] = await Promise.all([
              mongoClient.warehouseProducts.findOne({ _id: item.warehouseProductId }),
              item.warehouseProductId ? mongoClient.categories.findOne({ _id: item.warehouseProductId }) : null
            ])

            return {
              _id: item._id.toString(),
              quantity: item.quantity,
              deliveredQuantity: item.deliveredQuantity,
              returnedQuantity: item.returnedQuantity,
              warehouseProduct: warehouseProduct ? {
                _id: warehouseProduct._id.toString(),
                name: warehouseProduct.name,
                unit: warehouseProduct.unit,
                imageUrl: warehouseProduct.imageUrl,
                category: category ? {
                  name: category.name
                } : null
              } : null
            }
          })
        )

        return {
          _id: delivery._id.toString(),
          status: delivery.status,
          deliveryDate: delivery.deliveryDate,
          returnDate: delivery.returnDate,
          notes: delivery.notes,
          returnNotes: delivery.returnNotes,
          createdAt: delivery.createdAt,
          updatedAt: delivery.updatedAt,
          boutique: boutique ? {
            _id: boutique._id.toString(),
            name: boutique.name
          } : null,
          deliveryPerson: deliveryPerson ? {
            _id: deliveryPerson._id.toString(),
            firstName: deliveryPerson.firstName,
            lastName: deliveryPerson.lastName,
            phone: deliveryPerson.phone
          } : null,
          items: enrichedItems
        }
      })
    )

    console.log(`✅ ${enrichedDeliveries.length} livraisons trouvées`)
    return NextResponse.json(enrichedDeliveries)

  } catch (error: any) {
    console.error('Erreur lors de la récupération des livraisons:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des livraisons' },
      { status: 500 }
    )
  }
}

// POST /api/deliveries - Créer une nouvelle livraison
export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const body = await request.json()
    
    console.log('📦 Création d\'une nouvelle livraison:', body)
    
    const {
      boutiqueId,
      deliveryPersonId,
      items,
      notes
    } = body

    // Validation
    if (!boutiqueId || !deliveryPersonId || !items || items.length === 0) {
      return NextResponse.json(
        { error: 'Boutique, livreur et articles sont obligatoires' },
        { status: 400 }
      )
    }

    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && user.boutiqueId !== boutiqueId) {
      return NextResponse.json(
        { error: 'Accès non autorisé à cette boutique' },
        { status: 403 }
      )
    }

    // Vérifier que la boutique existe
    const boutique = await mongoClient.boutiques.findOne({ _id: new ObjectId(boutiqueId) })

    if (!boutique) {
      return NextResponse.json(
        { error: 'Boutique non trouvée' },
        { status: 404 }
      )
    }

    // Vérifier que le livreur existe et appartient à la boutique
    const deliveryPerson = await mongoClient.users.findOne({ 
      _id: new ObjectId(deliveryPersonId),
      role: UserRole.LIVREUR,
      boutiqueId: new ObjectId(boutiqueId)
    })

    if (!deliveryPerson) {
      return NextResponse.json(
        { error: 'Livreur non trouvé ou n\'appartient pas à cette boutique' },
        { status: 404 }
      )
    }

    // Vérifier que tous les produits existent et ont du stock
    for (const item of items) {
      const product = await mongoClient.warehouseProducts.findOne({ _id: new ObjectId(item.warehouseProductId) })

      if (!product) {
        return NextResponse.json(
          { error: `Produit ${item.warehouseProductId} non trouvé` },
          { status: 404 }
        )
      }

      if (product.currentStock < item.quantity) {
        return NextResponse.json(
          { error: `Stock insuffisant pour le produit ${product.name}. Stock disponible: ${product.currentStock}` },
          { status: 400 }
        )
      }
    }

    // Créer la livraison
    const deliveryData = {
      _id: new ObjectId(),
      status: DeliveryStatus.PENDING,
      boutiqueId: new ObjectId(boutiqueId),
      deliveryPersonId: new ObjectId(deliveryPersonId),
      notes: notes || null,
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const deliveryResult = await mongoClient.deliveries.insertOne(deliveryData)

    // Créer les articles de livraison et décrémenter le stock
    for (const item of items) {
      const itemData = {
        _id: new ObjectId(),
        deliveryId: deliveryData._id,
        warehouseProductId: new ObjectId(item.warehouseProductId),
        quantity: item.quantity,
        deliveredQuantity: 0,
        returnedQuantity: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      }

      await mongoClient.deliveryItems.insertOne(itemData)

      // Décrémenter le stock du produit
      await mongoClient.warehouseProducts.updateOne(
        { _id: new ObjectId(item.warehouseProductId) },
        { $inc: { currentStock: -item.quantity } }
      )
    }

    // Récupérer la livraison complète avec les relations
    const completeDelivery = await mongoClient.deliveries.findOne({ _id: deliveryData._id })

    if (!completeDelivery) {
      return NextResponse.json(
        { error: 'Erreur lors de la création de la livraison' },
        { status: 500 }
      )
    }

    console.log('✅ Livraison créée:', completeDelivery._id.toString())
    return NextResponse.json({
      _id: completeDelivery._id.toString(),
      status: completeDelivery.status,
      boutiqueId: completeDelivery.boutiqueId.toString(),
      deliveryPersonId: completeDelivery.deliveryPersonId.toString(),
      notes: completeDelivery.notes,
      createdAt: completeDelivery.createdAt,
      updatedAt: completeDelivery.updatedAt
    }, { status: 201 })

  } catch (error: any) {
    console.error('Erreur lors de la création de la livraison:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la création de la livraison' },
      { status: 500 }
    )
  }
}