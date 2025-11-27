import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { AssignmentStatus } from '@/lib/models';
import { buildOrganizationFilter, attachOrganization } from '@/lib/tenant';

// GET /api/warehouse/assignments - Récupérer toutes les affectations
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    // Vérifier les permissions
    if (user.role !== 'ADMIN' && user.role !== 'GESTIONNAIRE_STOCK') {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      )
    }

    const filter = buildOrganizationFilter(user)
    const assignments = await mongoClient.stockAssignments.find(filter).sort({ createdAt: -1 }).toArray()

    // Enrichir les données avec les informations des produits, boutiques et utilisateurs
    const enrichedAssignments = await Promise.all(
      assignments.map(async (assignment) => {
        const productFilter = buildOrganizationFilter(user, { _id: assignment.warehouseProductId })
        const boutiqueFilter = buildOrganizationFilter(user, { _id: assignment.boutiqueId })
        const assignedByFilter = buildOrganizationFilter(user, { _id: assignment.assignedById })
        const categoryFilter = assignment.warehouseProductId ? buildOrganizationFilter(user, { _id: assignment.warehouseProductId }) : null
        
        const [warehouseProduct, boutique, assignedBy, category] = await Promise.all([
          mongoClient.warehouseProducts.findOne(productFilter),
          mongoClient.boutiques.findOne(boutiqueFilter),
          mongoClient.users.findOne(assignedByFilter),
          categoryFilter ? mongoClient.categories.findOne(categoryFilter) : null
        ])

        return {
          _id: assignment._id.toString(),
          quantity: assignment.quantity,
          status: assignment.status,
          createdAt: assignment.createdAt,
          updatedAt: assignment.updatedAt,
          warehouseProduct: warehouseProduct ? {
            _id: warehouseProduct._id.toString(),
            name: warehouseProduct.name,
            unit: warehouseProduct.unit,
            currentStock: warehouseProduct.currentStock,
            category: category ? {
              name: category.name
            } : null
          } : null,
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

    return NextResponse.json(enrichedAssignments)
  } catch (error: any) {
    console.error('Erreur lors de la récupération des affectations:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des affectations' },
      { status: 500 }
    )
  }
}

// POST /api/warehouse/assignments - Créer une nouvelle affectation
export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const body = await request.json()
    const { warehouseProductId, boutiqueId, quantity } = body

    console.log('📦 Données d\'affectation reçues:', body)
    console.log('👤 Utilisateur connecté:', user.id)

    // Validation des champs requis
    if (!warehouseProductId || !boutiqueId || !quantity) {
      console.log('❌ Champs manquants:', { warehouseProductId, boutiqueId, quantity })
      return NextResponse.json(
        { error: 'Tous les champs sont requis' },
        { status: 400 }
      )
    }

    // Vérifier que la quantité est positive
    if (quantity <= 0) {
      console.log('❌ Quantité invalide:', quantity)
      return NextResponse.json(
        { error: 'La quantité doit être positive' },
        { status: 400 }
      )
    }

    // Vérifier les permissions
    if (user.role !== 'ADMIN' && user.role !== 'GESTIONNAIRE_STOCK') {
      console.log('❌ Permission refusée pour le rôle:', user.role)
      return NextResponse.json(
        { error: 'Vous n\'avez pas les droits pour effectuer cette action' },
        { status: 403 }
      )
    }

    console.log('🔍 Recherche du produit avec ID:', warehouseProductId)
    console.log('🔍 Type de warehouseProductId:', typeof warehouseProductId)
    
    // Vérifier que l'ID est valide avant de créer un ObjectId
    if (!ObjectId.isValid(warehouseProductId)) {
      console.log('❌ Format d\'ID invalide:', warehouseProductId)
      return NextResponse.json(
        { error: 'Format d\'ID de produit invalide' },
        { status: 400 }
      )
    }

    // Vérifier que le produit existe et a assez de stock
    const productObjectId = new ObjectId(warehouseProductId)
    console.log('🔍 ObjectId créé:', productObjectId.toString())
    
    const productFilter = buildOrganizationFilter(user, { _id: productObjectId })
    const product = await mongoClient.warehouseProducts.findOne(productFilter)

    if (!product) {
      console.log('❌ Produit non trouvé avec ID:', productObjectId.toString())
      
      // Lister tous les produits pour debug
      const allProducts = await mongoClient.warehouseProducts.find({}).toArray()
      console.log(`📦 Produits disponibles (${allProducts.length}):`)
      allProducts.forEach(p => {
        console.log(`   - ${p.name} (ID: ${p._id.toString()})`)
      })
      
      return NextResponse.json(
        { error: 'Produit non trouvé. Veuillez d\'abord créer des produits dans le Grand Dépôt.' },
        { status: 404 }
      )
    }

    console.log('✅ Produit trouvé:', product.name, 'Stock:', product.currentStock)

    if (product.currentStock < quantity) {
      console.log('❌ Stock insuffisant:', product.currentStock, '<', quantity)
      return NextResponse.json(
        { error: `Stock insuffisant. Stock disponible: ${product.currentStock} ${product.unit}` },
        { status: 400 }
      )
    }

    // Vérifier que la boutique existe et appartient à l'organisation
    const boutiqueFilter = buildOrganizationFilter(user, { _id: new ObjectId(boutiqueId) })
    const boutique = await mongoClient.boutiques.findOne(boutiqueFilter)

    if (!boutique) {
      console.log('❌ Boutique non trouvée:', boutiqueId)
      return NextResponse.json(
        { error: 'Boutique non trouvée. Veuillez d\'abord créer une boutique.' },
        { status: 404 }
      )
    }

    // Créer l'affectation (utiliser l'utilisateur connecté comme assignedById)
    const assignmentData = attachOrganization(user, {
      _id: new ObjectId(),
      warehouseProductId: new ObjectId(warehouseProductId),
      boutiqueId: new ObjectId(boutiqueId),
      quantity,
      assignedById: new ObjectId(user.id), // Utiliser l'utilisateur connecté
      status: AssignmentStatus.APPROVED,
      createdAt: new Date(),
      updatedAt: new Date()
    })

    const assignmentResult = await mongoClient.stockAssignments.insertOne(assignmentData)

    // Décrémenter le stock du grand dépôt
    await mongoClient.warehouseProducts.updateOne(
      { _id: new ObjectId(warehouseProductId) },
      { 
        $inc: { currentStock: -quantity },
        $set: { updatedAt: new Date() }
      }
    )

    // Créer ou mettre à jour le stock dans la boutique
    const stockFilter = buildOrganizationFilter(user, {
      warehouseProductId: new ObjectId(warehouseProductId),
      boutiqueId: new ObjectId(boutiqueId)
    })
    const existingStock = await mongoClient.stockItems.findOne(stockFilter)

    if (existingStock) {
      await mongoClient.stockItems.updateOne(
        { _id: existingStock._id },
        { 
          $inc: { quantity },
          $set: { updatedAt: new Date() }
        }
      )
    } else {
      const stockItemData = attachOrganization(user, {
        _id: new ObjectId(),
        warehouseProductId: new ObjectId(warehouseProductId),
        boutiqueId: new ObjectId(boutiqueId),
        quantity,
        reservedQuantity: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      await mongoClient.stockItems.insertOne(stockItemData)
    }

    console.log('✅ Affectation créée avec succès:', assignmentResult.insertedId.toString())

    return NextResponse.json({
      _id: assignmentResult.insertedId.toString(),
      warehouseProductId: assignmentData.warehouseProductId.toString(),
      boutiqueId: assignmentData.boutiqueId.toString(),
      quantity: assignmentData.quantity,
      assignedById: assignmentData.assignedById.toString(),
      status: assignmentData.status,
      createdAt: assignmentData.createdAt,
      updatedAt: assignmentData.updatedAt
    }, { status: 201 })
  } catch (error: any) {
    console.error('Erreur lors de la création de l\'affectation:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la création de l\'affectation' },
      { status: 500 }
    )
  }
}