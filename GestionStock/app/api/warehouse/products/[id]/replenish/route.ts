import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { ObjectId } from 'mongodb'
import { requireAuth } from '@/lib/auth'



// POST /api/warehouse/products/[id]/replenish - Réapprovisionner un produit
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    const { numberOfCartons, piecesPerCarton, totalQuantity, email } = await request.json()
    
    // Vérifier que l'ID est valide
    if (!id || id === 'undefined' || id === 'null' || !ObjectId.isValid(id)) {
      console.error('❌ ID de produit invalide:', id)
      return NextResponse.json(
        { error: 'ID de produit invalide' },
        { status: 400 }
      )
    }
    
    console.log('📦 Réapprovisionnement:', { 
      productId: id, 
      numberOfCartons, 
      piecesPerCarton, 
      totalQuantity, 
      email 
    })

    // Vérifier les permissions
    if (user.role !== 'ADMIN' && user.role !== 'GESTIONNAIRE_STOCK') {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      )
    }

    // Validation
    if (!numberOfCartons || !piecesPerCarton || !totalQuantity || !email) {
      return NextResponse.json(
        { error: 'Tous les champs sont obligatoires' },
        { status: 400 }
      )
    }

    if (numberOfCartons <= 0 || piecesPerCarton <= 0 || totalQuantity <= 0) {
      return NextResponse.json(
        { error: 'Les quantités doivent être positives' },
        { status: 400 }
      )
    }

    // Vérifier que le produit existe
    const product = await mongoClient.warehouseProducts.findOne({ _id: new ObjectId(id) })

    if (!product) {
      return NextResponse.json(
        { error: 'Produit non trouvé' },
        { status: 404 }
      )
    }

    // Mettre à jour le stock
    const updateData = {
      $inc: {
        currentStock: totalQuantity,
        numberOfCartons: numberOfCartons
      },
      $set: {
        piecesPerCarton: piecesPerCarton,
        updatedAt: new Date()
      }
    }

    const updateResult = await mongoClient.warehouseProducts.updateOne(
      { _id: new ObjectId(id) },
      updateData
    )

    if (updateResult.modifiedCount === 0) {
      return NextResponse.json(
        { error: 'Échec de la mise à jour du stock' },
        { status: 500 }
      )
    }

    // Récupérer le produit mis à jour avec les détails de la catégorie
    const updatedProduct = await mongoClient.warehouseProducts.findOne({ _id: new ObjectId(id) })
    const category = updatedProduct?.categoryId 
      ? await mongoClient.categories.findOne({ _id: updatedProduct.categoryId })
      : null

    const enrichedProduct = {
      _id: updatedProduct?._id.toString(),
      name: updatedProduct?.name,
      description: updatedProduct?.description,
      price: updatedProduct?.price,
      unit: updatedProduct?.unit,
      currentStock: updatedProduct?.currentStock,
      minStock: updatedProduct?.minStock,
      maxStock: updatedProduct?.maxStock,
      numberOfCartons: updatedProduct?.numberOfCartons,
      piecesPerCarton: updatedProduct?.piecesPerCarton,
      imageUrl: updatedProduct?.imageUrl,
      category: category ? {
        _id: category._id.toString(),
        name: category.name,
        description: category.description
      } : null,
      createdAt: updatedProduct?.createdAt,
      updatedAt: updatedProduct?.updatedAt
    }

    console.log('✅ Stock mis à jour:', {
      ancienStock: product.currentStock,
      nouveauStock: updatedProduct?.currentStock,
      ajout: totalQuantity
    })

    return NextResponse.json({
      success: true,
      product: enrichedProduct,
      addedQuantity: totalQuantity
    })

  } catch (error: any) {
    console.error('Erreur lors du réapprovisionnement:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors du réapprovisionnement du stock' },
      { status: 500 }
    )
  }
}
