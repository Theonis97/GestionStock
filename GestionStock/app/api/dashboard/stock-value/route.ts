import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { buildOrganizationFilter } from '@/lib/tenant';

// GET /api/dashboard/stock-value - Calculer la valeur totale des stocks
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    // Vérifier les permissions - seulement admins et gestionnaires de stock
    if (user.role !== 'ADMIN' && user.role !== 'GESTIONNAIRE_STOCK') {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    // Filtrer par organisation
    const orgFilter = buildOrganizationFilter(user)
    
    // Récupérer tous les produits du Grand Dépôt avec leurs prix (de l'organisation)
    const warehouseProducts = await mongoClient.warehouseProducts.find(orgFilter).toArray()

    // Récupérer tous les stock items des boutiques (de l'organisation)
    const boutiqueStockItems = await mongoClient.stockItems.find(orgFilter).toArray()

    // Enrichir les stock items avec les informations des produits et boutiques
    const enrichedStockItems = await Promise.all(
      boutiqueStockItems.map(async (item) => {
        const productFilter = buildOrganizationFilter(user, { _id: item.warehouseProductId })
        const boutiqueFilter = buildOrganizationFilter(user, { _id: item.boutiqueId })
        const [warehouseProduct, boutique] = await Promise.all([
          mongoClient.warehouseProducts.findOne(productFilter),
          mongoClient.boutiques.findOne(boutiqueFilter)
        ])

        return {
          _id: item._id.toString(),
          quantity: item.quantity,
          warehouseProduct: warehouseProduct ? {
            _id: warehouseProduct._id.toString(),
            name: warehouseProduct.name,
            price: warehouseProduct.price,
            unit: warehouseProduct.unit
          } : null,
          boutique: boutique ? {
            _id: boutique._id.toString(),
            name: boutique.name
          } : null
        }
      })
    )

    // Calculer la valeur du stock en dépôt
    const warehouseValue = warehouseProducts.reduce((total: number, product: any) => {
      return total + (product.price * product.currentStock)
    }, 0)

    // Calculer la valeur du stock dans les boutiques
    const boutiqueValue = enrichedStockItems.reduce((total: number, item: any) => {
      if (item.warehouseProduct) {
        return total + (item.warehouseProduct.price * item.quantity)
      }
      return total
    }, 0)

    // Calculer la valeur totale
    const totalValue = warehouseValue + boutiqueValue

    // Grouper par boutique pour les détails
    const boutiqueDetails = enrichedStockItems.reduce((acc: Record<string, any>, item: any) => {
      if (!item.boutique || !item.warehouseProduct) return acc
      
      const boutiqueId = item.boutique._id
      const boutiqueName = item.boutique.name
      
      if (!acc[boutiqueId]) {
        acc[boutiqueId] = {
          id: boutiqueId,
          name: boutiqueName,
          value: 0,
          items: []
        }
      }
      
      const itemValue = item.warehouseProduct.price * item.quantity
      acc[boutiqueId].value += itemValue
      acc[boutiqueId].items.push({
        productName: item.warehouseProduct.name,
        quantity: item.quantity,
        unit: item.warehouseProduct.unit,
        price: item.warehouseProduct.price,
        value: itemValue
      })
      
      return acc
    }, {} as Record<string, any>)

    const result = {
      warehouse: {
        value: warehouseValue,
        products: warehouseProducts.map((product: any) => ({
          name: product.name,
          quantity: product.currentStock,
          unit: product.unit,
          price: product.price,
          value: product.price * product.currentStock
        }))
      },
      boutiques: Object.values(boutiqueDetails),
      total: {
        value: totalValue,
        warehouseValue,
        boutiqueValue
      }
    }

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Erreur lors du calcul de la valeur des stocks:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors du calcul de la valeur des stocks' },
      { status: 500 }
    )
  }
}