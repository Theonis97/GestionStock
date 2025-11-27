import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    
    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && user.boutiqueId !== id) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
    }
    
    const deliveries = await mongoClient.deliveries.find({ 
      boutiqueId: new ObjectId(id) 
    }).sort({ createdAt: -1 }).toArray()

    // Enrichir les données avec les informations des livreurs et items
    const enrichedDeliveries = await Promise.all(
      deliveries.map(async (delivery) => {
        const [deliveryPerson, items] = await Promise.all([
          mongoClient.users.findOne({ _id: delivery.deliveryPersonId }),
          mongoClient.deliveryItems.find({ deliveryId: delivery._id }).toArray()
        ])

        // Enrichir les items avec les informations des produits
        const enrichedItems = await Promise.all(
          items.map(async (item) => {
            const product = await mongoClient.warehouseProducts.findOne({ _id: item.warehouseProductId })
            return {
              _id: item._id.toString(),
              quantity: item.quantity,
              deliveredQuantity: item.deliveredQuantity,
              returnedQuantity: item.returnedQuantity,
              unitPrice: product?.price || 0, // Utiliser le prix du produit
              totalPrice: (product?.price || 0) * item.quantity, // Calculer le prix total
              warehouseProduct: product ? {
                _id: product._id.toString(),
                name: product.name,
                unit: product.unit,
                price: product.price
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
          deliveryPerson: deliveryPerson ? {
            _id: deliveryPerson._id.toString(),
            firstName: deliveryPerson.firstName,
            lastName: deliveryPerson.lastName,
            email: deliveryPerson.email
          } : null,
          items: enrichedItems
        }
      })
    )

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