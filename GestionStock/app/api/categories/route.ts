import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { buildOrganizationFilter, attachOrganization } from '@/lib/tenant'

export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const boutiqueId = searchParams.get('boutiqueId')

    console.log('🔍 API Categories - BoutiqueId reçu:', boutiqueId)

    let categories
    const orgFilter = buildOrganizationFilter(user)
    
    if (user.role === 'ADMIN' || user.role === 'GESTIONNAIRE_STOCK') {
      // Les admins et gestionnaires de stock voient toutes les catégories de leur organisation
      console.log('🔓 Récupération de toutes les catégories (admin/gestionnaire)')
      
      const filter: any = { ...orgFilter }
      if (boutiqueId) {
        filter.boutiqueId = new ObjectId(boutiqueId)
      }
      
      categories = await mongoClient.categories.find(filter).sort({ createdAt: -1 }).toArray()
    } else if (user.role === 'GESTIONNAIRE_BOUTIQUE') {
      // Les gestionnaires de boutique voient seulement les catégories de leur boutique
      console.log('🏪 Récupération des catégories de la boutique')
      
      if (!user.boutiqueId) {
        console.log('❌ Aucune boutique associée')
        return NextResponse.json([])
      }
      
      const filter = { ...orgFilter, boutiqueId: new ObjectId(user.boutiqueId) }
      categories = await mongoClient.categories.find(filter).sort({ createdAt: -1 }).toArray()
    } else {
      console.log('❌ Rôle non autorisé')
      return NextResponse.json({ error: 'Rôle non autorisé' }, { status: 403 })
    }

    // Enrichir les données avec les informations des boutiques
    const enrichedCategories = await Promise.all(
      categories.map(async (category) => {
        let boutique = null
        if (category.boutiqueId) {
          const boutiqueFilter = buildOrganizationFilter(user, { _id: category.boutiqueId })
          boutique = await mongoClient.boutiques.findOne(boutiqueFilter)
        }

        return {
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
      })
    )

    console.log(`✅ ${enrichedCategories.length} catégories trouvées`)
    return NextResponse.json(enrichedCategories)
  } catch (error: any) {
    console.error('Erreur lors de la récupération des catégories:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des catégories' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const body = await request.json()
    console.log('Données reçues pour création catégorie:', body)
    
    const { name, description, boutiqueId } = body

    if (!name) {
      console.log('Nom manquant')
      return NextResponse.json(
        { error: 'Le nom est obligatoire' },
        { status: 400 }
      )
    }

    // Déterminer la boutique selon le rôle de l'utilisateur
    let targetBoutiqueId = boutiqueId

    if (user.role === 'GESTIONNAIRE_BOUTIQUE') {
      // Les gestionnaires de boutique créent des catégories pour leur boutique
      if (!user.boutiqueId) {
        return NextResponse.json(
          { error: 'Aucune boutique associée' },
          { status: 400 }
        )
      }
      targetBoutiqueId = user.boutiqueId
    } else if (user.role === 'ADMIN' || user.role === 'GESTIONNAIRE_STOCK') {
      // Les admins et gestionnaires de stock peuvent créer des catégories globales ou pour une boutique spécifique
      if (boutiqueId) {
        // Vérifier que la boutique existe et appartient à l'organisation
        const boutiqueFilter = buildOrganizationFilter(user, { _id: new ObjectId(boutiqueId) })
        const boutique = await mongoClient.boutiques.findOne(boutiqueFilter)
        if (!boutique) {
          return NextResponse.json(
            { error: 'Boutique non trouvée' },
            { status: 404 }
          )
        }
      }
    } else {
      return NextResponse.json({ error: 'Rôle non autorisé' }, { status: 403 })
    }

    const categoryData = attachOrganization(user, {
      _id: new ObjectId(),
      name,
      description: description || null,
      boutiqueId: targetBoutiqueId ? new ObjectId(targetBoutiqueId) : undefined,
      createdAt: new Date(),
      updatedAt: new Date()
    })

    const result = await mongoClient.categories.insertOne(categoryData)

    console.log('Catégorie créée avec succès:', result.insertedId.toString())

    return NextResponse.json({
      _id: result.insertedId.toString(),
      name: categoryData.name,
      description: categoryData.description,
      boutiqueId: categoryData.boutiqueId?.toString() || null,
      createdAt: categoryData.createdAt,
      updatedAt: categoryData.updatedAt
    }, { status: 201 })
  } catch (error: any) {
    console.error('Erreur lors de la création de la catégorie:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la création de la catégorie' },
      { status: 500 }
    )
  }
}