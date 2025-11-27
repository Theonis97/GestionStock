import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { buildOrganizationFilter, attachOrganization } from '@/lib/tenant';

// GET /api/warehouse/products - Récupérer tous les produits du grand dépôt (MongoDB natif)
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    // Vérifier les permissions
    // Tous les rôles peuvent voir les produits (nécessaire pour créer des commandes)
    // Seuls ADMIN et GESTIONNAIRE_STOCK peuvent modifier

    const filter = buildOrganizationFilter(user)
    const products = await mongoClient.warehouseProducts.find(filter).sort({ createdAt: -1 }).toArray()

    // Enrichir les données avec les informations de catégorie
    const enrichedProducts = await Promise.all(
      products.map(async (product) => {
        // Vérifier si le produit a un categoryId
        const category = product.categoryId 
          ? await mongoClient.categories.findOne({ _id: product.categoryId })
          : null
        
        return {
          _id: product._id.toString(),
          name: product.name,
          description: product.description || '',
          categoryId: product.categoryId ? product.categoryId.toString() : '',
          price: product.price || 0,
          currentStock: product.currentStock || 0,
          minStock: product.minStock || 0,
          maxStock: product.maxStock || 0,
          unit: product.unit || '',
          imageUrl: product.imageUrl || '',
          numberOfCartons: product.numberOfCartons || 0,
          piecesPerCarton: product.piecesPerCarton || 0,
          isActive: product.isActive !== undefined ? product.isActive : true,
          category: category ? {
            _id: category._id.toString(),
            name: category.name,
            description: category.description || ''
          } : null,
          createdAt: product.createdAt || new Date(),
          updatedAt: product.updatedAt || new Date()
        }
      })
    )

    return NextResponse.json(enrichedProducts)
  } catch (error: any) {
    console.error('❌ Erreur lors de la récupération des produits:', error)
    console.error('Stack:', error.stack)
    
    // Si l'erreur vient de l'authentification
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { 
        error: 'Erreur lors de la récupération des produits',
        details: error.message 
      },
      { status: 500 }
    )
  }
}

// POST /api/warehouse/products - Créer un nouveau produit dans le grand dépôt
export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const body = await request.json()
    console.log('📦 Données reçues pour création produit:', body)
    const { name, description, categoryId, price, currentStock, minStock, maxStock, unit, imageUrl, numberOfCartons, piecesPerCarton } = body
    console.log('🖼️ Image URL reçue:', imageUrl)
    console.log('📦 Cartons:', numberOfCartons, 'Pièces par carton:', piecesPerCarton)

    // Validation
    if (!name || !categoryId || price === undefined || currentStock === undefined || minStock === undefined || maxStock === undefined || !unit) {
      console.log('❌ Validation échouée:', { name, categoryId, price, currentStock, minStock, maxStock, unit })
      return NextResponse.json(
        { error: 'Tous les champs obligatoires doivent être remplis' },
        { status: 400 }
      )
    }

    if (minStock < 0 || maxStock < 0 || currentStock < 0) {
      return NextResponse.json(
        { error: 'Les valeurs de stock ne peuvent pas être négatives' },
        { status: 400 }
      )
    }

    if (minStock >= maxStock) {
      return NextResponse.json(
        { error: 'Le stock minimum doit être inférieur au stock maximum' },
        { status: 400 }
      )
    }

    // Vérifier que la catégorie existe et appartient à l'organisation
    const categoryFilter = buildOrganizationFilter(user, { _id: new ObjectId(categoryId) })
    const category = await mongoClient.categories.findOne(categoryFilter)

    if (!category) {
      return NextResponse.json(
        { error: 'Catégorie non trouvée' },
        { status: 404 }
      )
    }

    const productData = attachOrganization(user, {
      _id: new ObjectId(),
      name,
      description: description || '',
      categoryId: new ObjectId(categoryId),
      price: price || 0,
      currentStock,
      minStock,
      maxStock,
      unit,
      imageUrl: imageUrl || '',
      numberOfCartons: numberOfCartons || 0,
      piecesPerCarton: piecesPerCarton || 0,
      createdAt: new Date(),
      updatedAt: new Date()
    })

    const result = await mongoClient.warehouseProducts.insertOne(productData)

    const productResponse = {
      _id: result.insertedId.toString(),
      name: productData.name,
      description: productData.description,
      categoryId: productData.categoryId.toString(),
      price: productData.price,
      currentStock: productData.currentStock,
      minStock: productData.minStock,
      maxStock: productData.maxStock,
      unit: productData.unit,
      imageUrl: productData.imageUrl,
      numberOfCartons: productData.numberOfCartons,
      piecesPerCarton: productData.piecesPerCarton,
      category: {
        _id: category._id.toString(),
        name: category.name,
        description: category.description
      },
      createdAt: productData.createdAt,
      updatedAt: productData.updatedAt
    }

    console.log('✅ Produit créé avec imageUrl:', productResponse.imageUrl)
    return NextResponse.json(productResponse, { status: 201 })
  } catch (error) {
    console.error('Erreur lors de la création du produit:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la création du produit' },
      { status: 500 }
    )
  }
}
