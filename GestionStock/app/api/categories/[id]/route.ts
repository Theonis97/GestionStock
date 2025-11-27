import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params

    const category = await mongoClient.categories.findOne({ _id: new ObjectId(id) })

    if (!category) {
      return NextResponse.json(
        { error: 'Catégorie non trouvée' },
        { status: 404 }
      )
    }

    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && user.boutiqueId !== category.boutiqueId?.toString()) {
      return NextResponse.json(
        { error: 'Accès non autorisé à cette catégorie' },
        { status: 403 }
      )
    }

    // Récupérer les informations de la boutique si elle existe
    let boutique = null
    if (category.boutiqueId) {
      boutique = await mongoClient.boutiques.findOne({ _id: category.boutiqueId })
    }

    const categoryResponse = {
      _id: category._id.toString(),
      name: category.name,
      description: category.description,
      boutiqueId: category.boutiqueId?.toString() || null,
      boutique: boutique ? {
        _id: boutique._id.toString(),
        name: boutique.name,
        email: boutique.email
      } : null,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt
    }

    return NextResponse.json(categoryResponse)
  } catch (error: any) {
    console.error('Erreur lors de la récupération de la catégorie:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération de la catégorie' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    const body = await request.json()
    const { name, description, boutiqueId } = body

    if (!name) {
      return NextResponse.json(
        { error: 'Le nom est obligatoire' },
        { status: 400 }
      )
    }

    // Vérifier que la catégorie existe
    const existingCategory = await mongoClient.categories.findOne({ _id: new ObjectId(id) })

    if (!existingCategory) {
      return NextResponse.json(
        { error: 'Catégorie non trouvée' },
        { status: 404 }
      )
    }

    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && user.boutiqueId !== existingCategory.boutiqueId?.toString()) {
      return NextResponse.json(
        { error: 'Accès non autorisé à cette catégorie' },
        { status: 403 }
      )
    }

    // Déterminer la boutique selon le rôle de l'utilisateur
    let targetBoutiqueId = boutiqueId

    if (user.role === 'GESTIONNAIRE_BOUTIQUE') {
      // Les gestionnaires de boutique ne peuvent modifier que leur boutique
      targetBoutiqueId = user.boutiqueId
    } else if (user.role === 'ADMIN' || user.role === 'GESTIONNAIRE_STOCK') {
      // Les admins et gestionnaires de stock peuvent assigner à n'importe quelle boutique
      if (boutiqueId) {
        // Vérifier que la boutique existe
        const boutique = await mongoClient.boutiques.findOne({ _id: new ObjectId(boutiqueId) })
        if (!boutique) {
          return NextResponse.json(
            { error: 'Boutique non trouvée' },
            { status: 404 }
          )
        }
      }
    }

    const updateData: any = {
      name,
      description: description || null,
      updatedAt: new Date()
    }

    if (targetBoutiqueId) {
      updateData.boutiqueId = new ObjectId(targetBoutiqueId)
    } else {
      updateData.boutiqueId = null
    }

    const result = await mongoClient.categories.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    )

    if (result.modifiedCount === 0) {
      return NextResponse.json(
        { error: 'Aucune modification effectuée' },
        { status: 400 }
      )
    }

    // Récupérer la catégorie mise à jour
    const updatedCategory = await mongoClient.categories.findOne({ _id: new ObjectId(id) })

    return NextResponse.json({
      _id: updatedCategory?._id.toString(),
      name: updatedCategory?.name,
      description: updatedCategory?.description,
      boutiqueId: updatedCategory?.boutiqueId?.toString() || null,
      createdAt: updatedCategory?.createdAt,
      updatedAt: updatedCategory?.updatedAt
    })
  } catch (error: any) {
    console.error('Erreur lors de la mise à jour de la catégorie:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour de la catégorie' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params

    // Vérifier que la catégorie existe
    const existingCategory = await mongoClient.categories.findOne({ _id: new ObjectId(id) })

    if (!existingCategory) {
      return NextResponse.json(
        { error: 'Catégorie non trouvée' },
        { status: 404 }
      )
    }

    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && user.boutiqueId !== existingCategory.boutiqueId?.toString()) {
      return NextResponse.json(
        { error: 'Accès non autorisé à cette catégorie' },
        { status: 403 }
      )
    }

    // Vérifier s'il y a des produits associés à cette catégorie
    const productsCount = await mongoClient.warehouseProducts.countDocuments({ 
      categoryId: new ObjectId(id) 
    })

    if (productsCount > 0) {
      return NextResponse.json(
        { error: `Impossible de supprimer cette catégorie car ${productsCount} produit(s) y sont associés` },
        { status: 400 }
      )
    }

    // Supprimer la catégorie
    const result = await mongoClient.categories.deleteOne({ _id: new ObjectId(id) })

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: 'Erreur lors de la suppression' },
        { status: 500 }
      )
    }

    return NextResponse.json({ message: 'Catégorie supprimée avec succès' })
  } catch (error: any) {
    console.error('Erreur lors de la suppression de la catégorie:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la suppression de la catégorie' },
      { status: 500 }
    )
  }
}