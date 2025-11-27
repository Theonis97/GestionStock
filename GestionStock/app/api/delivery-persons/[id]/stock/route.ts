import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { UserRole } from '@/lib/models';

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

    // Récupérer le stock du livreur
    const deliveryPersonStocks = await mongoClient.deliveryPersonStocks.find({
      deliveryPersonId: new ObjectId(id)
    }).sort({ createdAt: -1 }).toArray()

    // Enrichir les données avec les informations des produits
    const enrichedStocks = await Promise.all(
      deliveryPersonStocks.map(async (stock) => {
        const warehouseProduct = await mongoClient.warehouseProducts.findOne({ _id: stock.warehouseProductId })
        
        let category = null
        if (warehouseProduct?.categoryId) {
          category = await mongoClient.categories.findOne({ _id: warehouseProduct.categoryId })
        }

        return {
          id: stock._id.toString(),
          _id: stock._id.toString(),
          quantity: stock.quantity,
          reservedQuantity: stock.reservedQuantity || 0,
          warehouseProduct: warehouseProduct ? {
            id: warehouseProduct._id.toString(),
            _id: warehouseProduct._id.toString(),
            name: warehouseProduct.name,
            unit: warehouseProduct.unit,
            imageUrl: warehouseProduct.imageUrl,
            price: warehouseProduct.price,
            category: category ? {
              name: category.name
            } : null
          } : null
        }
      })
    )

    return NextResponse.json(enrichedStocks)

  } catch (error: any) {
    console.error('Erreur lors de la récupération du stock du livreur:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: error.message || 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}