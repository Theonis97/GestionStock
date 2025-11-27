import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { UserRole } from '@/lib/models';

export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const boutiqueId = searchParams.get('boutiqueId')
    const deliveryPersonId = searchParams.get('deliveryPersonId')

    // Construire le filtre selon les permissions et les paramètres
    const filter: any = {}
    
    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE') {
      // Les gestionnaires de boutique ne voient que les stocks des livreurs de leur boutique
      if (!user.boutiqueId) {
        return NextResponse.json({ error: 'Aucune boutique associée' }, { status: 400 })
      }
      // Filtrer par boutique via les livreurs
      const deliveryPersons = await mongoClient.users.find({ 
        boutiqueId: new ObjectId(user.boutiqueId),
        role: UserRole.LIVREUR
      }).toArray()
      
      const deliveryPersonIds = deliveryPersons.map(dp => dp._id)
      filter.deliveryPersonId = { $in: deliveryPersonIds }
    } else if (user.role === 'LIVREUR') {
      // Les livreurs ne voient que leur propre stock
      filter.deliveryPersonId = new ObjectId(user.id)
    }
    
    // Appliquer les filtres supplémentaires pour les admins/gestionnaires de stock
    if (boutiqueId && (user.role === 'ADMIN' || user.role === 'GESTIONNAIRE_STOCK')) {
      const deliveryPersons = await mongoClient.users.find({ 
        boutiqueId: new ObjectId(boutiqueId),
        role: UserRole.LIVREUR
      }).toArray()
      
      const deliveryPersonIds = deliveryPersons.map(dp => dp._id)
      filter.deliveryPersonId = { $in: deliveryPersonIds }
    }
    
    if (deliveryPersonId && (user.role === 'ADMIN' || user.role === 'GESTIONNAIRE_STOCK')) {
      filter.deliveryPersonId = new ObjectId(deliveryPersonId)
    }

    const deliveryPersonStocks = await mongoClient.deliveryPersonStocks.find(filter).sort({ createdAt: -1 }).toArray()

    // Enrichir les données avec les informations des livreurs et produits
    const enrichedStocks = await Promise.all(
      deliveryPersonStocks.map(async (stock) => {
        const [deliveryPerson, warehouseProduct, category] = await Promise.all([
          mongoClient.users.findOne({ _id: stock.deliveryPersonId }),
          mongoClient.warehouseProducts.findOne({ _id: stock.warehouseProductId }),
          stock.warehouseProductId ? mongoClient.categories.findOne({ _id: stock.warehouseProductId }) : null
        ])

        // Récupérer les informations de la boutique du livreur
        let boutique = null
        if (deliveryPerson?.boutiqueId) {
          boutique = await mongoClient.boutiques.findOne({ _id: deliveryPerson.boutiqueId })
        }

        return {
          _id: stock._id.toString(),
          quantity: stock.quantity,
          createdAt: stock.createdAt,
          updatedAt: stock.updatedAt,
          deliveryPerson: deliveryPerson ? {
            _id: deliveryPerson._id.toString(),
            firstName: deliveryPerson.firstName,
            lastName: deliveryPerson.lastName,
            email: deliveryPerson.email,
            boutique: boutique ? {
              _id: boutique._id.toString(),
              name: boutique.name
            } : null
          } : null,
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

    return NextResponse.json(enrichedStocks)

  } catch (error: any) {
    console.error('Erreur lors de la récupération du stock des livreurs:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}