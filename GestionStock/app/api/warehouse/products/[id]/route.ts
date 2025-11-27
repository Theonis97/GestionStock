import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { buildOrganizationFilter } from '@/lib/tenant';

// GET /api/warehouse/products/[id] - Récupérer un produit spécifique
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    
    // Vérifier que l'ID est valide
    if (!id || id === 'undefined' || id === 'null') {
      console.error('❌ ID de produit invalide:', id)
      return NextResponse.json(
        { error: 'ID de produit invalide' },
        { status: 400 }
      )
    }
    
    // Vérifier que l'ID est un ObjectId valide
    if (!ObjectId.isValid(id)) {
      console.error('❌ Format d\'ID invalide:', id)
      return NextResponse.json(
        { error: 'Format d\'ID invalide' },
        { status: 400 }
      )
    }
    
    const productFilter = buildOrganizationFilter(user, { _id: new ObjectId(id) })
    const product = await mongoClient.warehouseProducts.findOne(productFilter)

    if (!product) {
      return NextResponse.json(
        { error: 'Produit non trouvé' },
        { status: 404 }
      )
    }

    // Enrichir les données avec les informations de la catégorie, stock items et assignments
    const categoryFilter = buildOrganizationFilter(user, { _id: product.categoryId })
    const stockItemsFilter = buildOrganizationFilter(user, { warehouseProductId: product._id })
    const assignmentsFilter = buildOrganizationFilter(user, { warehouseProductId: product._id })
    
    const [category, stockItems, assignments] = await Promise.all([
      mongoClient.categories.findOne(categoryFilter),
      mongoClient.stockItems.find(stockItemsFilter).toArray(),
      mongoClient.stockAssignments.find(assignmentsFilter).sort({ createdAt: -1 }).toArray()
    ])

    // Enrichir les stock items avec les informations des boutiques
    const enrichedStockItems = await Promise.all(
      stockItems.map(async (item) => {
        const boutiqueFilter = buildOrganizationFilter(user, { _id: item.boutiqueId })
        const boutique = await mongoClient.boutiques.findOne(boutiqueFilter)
        return {
          _id: item._id.toString(),
          quantity: item.quantity,
          createdAt: item.createdAt,
          updatedAt: item.updatedAt,
          boutique: boutique ? {
            _id: boutique._id.toString(),
            name: boutique.name,
            address: boutique.address
          } : null
        }
      })
    )

    // Enrichir les assignments avec les informations des boutiques et utilisateurs
    const enrichedAssignments = await Promise.all(
      assignments.map(async (assignment) => {
        const assignmentBoutiqueFilter = buildOrganizationFilter(user, { _id: assignment.boutiqueId })
        const assignmentAssignedByFilter = buildOrganizationFilter(user, { _id: assignment.assignedById })
        const [boutique, assignedBy] = await Promise.all([
          mongoClient.boutiques.findOne(assignmentBoutiqueFilter),
          mongoClient.users.findOne(assignmentAssignedByFilter)
        ])

        return {
          _id: assignment._id.toString(),
          quantity: assignment.quantity,
          status: assignment.status,
          createdAt: assignment.createdAt,
          updatedAt: assignment.updatedAt,
          boutique: boutique ? {
            _id: boutique._id.toString(),
            name: boutique.name,
            address: boutique.address
          } : null,
          assignedBy: assignedBy ? {
            firstName: assignedBy.firstName,
            lastName: assignedBy.lastName,
            email: assignedBy.email
          } : null
        }
      })
    )

    const productResponse = {
      _id: product._id.toString(),
      name: product.name,
      description: product.description,
      unit: product.unit,
      minStock: product.minStock,
      maxStock: product.maxStock,
      currentStock: product.currentStock,
      numberOfCartons: product.numberOfCartons,
      piecesPerCarton: product.piecesPerCarton,
      imageUrl: product.imageUrl,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
      category: category ? {
        _id: category._id.toString(),
        name: category.name,
        description: category.description
      } : null,
      stockItems: enrichedStockItems,
      assignments: enrichedAssignments
    }

    return NextResponse.json(productResponse)
  } catch (error: any) {
    console.error('Erreur lors de la récupération du produit:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération du produit' },
      { status: 500 }
    )
  }
}

// PUT /api/warehouse/products/[id] - Mettre à jour un produit
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    const body = await request.json()
    
    // Vérifier que l'ID est valide
    if (!id || id === 'undefined' || id === 'null' || !ObjectId.isValid(id)) {
      console.error('❌ ID de produit invalide:', id)
      return NextResponse.json(
        { error: 'ID de produit invalide' },
        { status: 400 }
      )
    }
    
    console.log('📝 Mise à jour du produit:', { productId: id, data: body })
    
    const { 
      name, 
      description, 
      categoryId, 
      unit, 
      minStock, 
      maxStock, 
      currentStock,
      numberOfCartons, 
      piecesPerCarton, 
      imageUrl 
    } = body

    // Validation
    if (!name || !categoryId || !unit) {
      return NextResponse.json(
        { error: 'Nom, catégorie et unité sont obligatoires' },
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

    // Vérifier que le produit existe et appartient à l'organisation
    const existingProductFilter = buildOrganizationFilter(user, { _id: new ObjectId(id) })
    const existingProduct = await mongoClient.warehouseProducts.findOne(existingProductFilter)

    if (!existingProduct) {
      return NextResponse.json(
        { error: 'Produit non trouvé' },
        { status: 404 }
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

    // Mettre à jour le produit
    const updateData = {
      name,
      description: description || '',
      categoryId: new ObjectId(categoryId),
      unit,
      minStock,
      maxStock,
      currentStock,
      numberOfCartons: numberOfCartons || 0,
      piecesPerCarton: piecesPerCarton || 0,
      imageUrl: imageUrl || '',
      updatedAt: new Date()
    }

    await mongoClient.warehouseProducts.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    )

    console.log('✅ Produit mis à jour:', name)
    return NextResponse.json({
      _id: id,
      name: updateData.name,
      description: updateData.description,
      unit: updateData.unit,
      minStock: updateData.minStock,
      maxStock: updateData.maxStock,
      currentStock: updateData.currentStock,
      numberOfCartons: updateData.numberOfCartons,
      piecesPerCarton: updateData.piecesPerCarton,
      imageUrl: updateData.imageUrl,
      updatedAt: updateData.updatedAt,
      category: {
        _id: category._id.toString(),
        name: category.name,
        description: category.description
      }
    })

  } catch (error: any) {
    console.error('Erreur lors de la mise à jour du produit:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour du produit' },
      { status: 500 }
    )
  }
}

// DELETE /api/warehouse/products/[id] - Supprimer un produit
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    
    // Vérifier que l'ID est valide
    if (!id || id === 'undefined' || id === 'null' || !ObjectId.isValid(id)) {
      console.error('❌ ID de produit invalide:', id)
      return NextResponse.json(
        { error: 'ID de produit invalide' },
        { status: 400 }
      )
    }
    
    console.log('🗑️ Suppression du produit:', { productId: id })

    // Vérifier que le produit existe et appartient à l'organisation
    const productFilter = buildOrganizationFilter(user, { _id: new ObjectId(id) })
    const product = await mongoClient.warehouseProducts.findOne(productFilter)

    if (!product) {
      return NextResponse.json(
        { error: 'Produit non trouvé' },
        { status: 404 }
      )
    }

    // Récupérer les données liées (de l'organisation)
    const stockItemsFilter = buildOrganizationFilter(user, { warehouseProductId: new ObjectId(id) })
    const assignmentsFilter = buildOrganizationFilter(user, { warehouseProductId: new ObjectId(id) })
    const [stockItems, assignments] = await Promise.all([
      mongoClient.stockItems.find(stockItemsFilter).toArray(),
      mongoClient.stockAssignments.find(assignmentsFilter).toArray()
    ])

    console.log('📊 Données liées trouvées:', {
      stockItems: stockItems.length,
      assignments: assignments.length
    })

    // Supprimer toutes les données liées
    await Promise.all([
      // Supprimer tous les stockItems liés à ce produit
      stockItems.length > 0 ? mongoClient.stockItems.deleteMany({ warehouseProductId: new ObjectId(id) }) : Promise.resolve(),
      
      // Supprimer toutes les affectations liées à ce produit
      assignments.length > 0 ? mongoClient.stockAssignments.deleteMany({ warehouseProductId: new ObjectId(id) }) : Promise.resolve(),
      
      // Supprimer le produit lui-même
      mongoClient.warehouseProducts.deleteOne({ _id: new ObjectId(id) })
    ])

    console.log('✅ Produit et données liées supprimés:', product.name)

    return NextResponse.json({
      success: true,
      message: `Produit "${product.name}" supprimé avec succès`,
      deletedData: {
        stockItems: stockItems.length,
        assignments: assignments.length
      }
    })

  } catch (error: any) {
    console.error('Erreur lors de la suppression:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la suppression du produit' },
      { status: 500 }
    )
  }
}