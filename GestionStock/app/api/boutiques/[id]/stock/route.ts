import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { buildOrganizationFilter } from '@/lib/tenant';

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
    
    const stockFilter = buildOrganizationFilter(user, { boutiqueId: new ObjectId(id) })
    const stockItems = await mongoClient.stockItems.find(stockFilter).sort({ createdAt: -1 }).toArray()

    // Enrichir les données avec les informations des produits et catégories
    const enrichedStockItems = await Promise.all(
      stockItems.map(async (stockItem) => {
        const productFilter = buildOrganizationFilter(user, { _id: stockItem.warehouseProductId })
        const product = await mongoClient.warehouseProducts.findOne(productFilter)
        
        let category = null
        if (product?.categoryId) {
          const categoryFilter = buildOrganizationFilter(user, { _id: product.categoryId })
          category = await mongoClient.categories.findOne(categoryFilter)
        }

        return {
          _id: stockItem._id.toString(),
          quantity: stockItem.quantity,
          reservedQuantity: stockItem.reservedQuantity,
          createdAt: stockItem.createdAt,
          updatedAt: stockItem.updatedAt,
          warehouseProduct: product ? {
            _id: product._id.toString(),
            id: product._id.toString(), // Alias pour compatibilité
            name: product.name,
            description: product.description || '',
            unit: product.unit,
            imageUrl: product.imageUrl || '/placeholder-product.svg',
            price: product.price,
            currentStock: product.currentStock,
            minStock: product.minStock,
            maxStock: product.maxStock,
            category: category ? {
              _id: category._id.toString(),
              id: category._id.toString(), // Alias
              name: category.name
            } : null
          } : null
        }
      })
    )

    // Trier par nom de produit
    enrichedStockItems.sort((a, b) => {
      if (!a.warehouseProduct || !b.warehouseProduct) return 0
      return a.warehouseProduct.name.localeCompare(b.warehouseProduct.name)
    })

    return NextResponse.json(enrichedStockItems)
  } catch (error: any) {
    console.error('Erreur lors de la récupération du stock:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération du stock' },
      { status: 500 }
    )
  }
}