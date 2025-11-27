import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { ObjectId } from 'mongodb'
import { UserRole } from '@/lib/models';
import { attachOrganization, buildOrganizationFilter } from '@/lib/tenant'

export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    
    // Vérifier les permissions - admins et gestionnaires de stock peuvent créer des utilisateurs
    if (user.role !== 'ADMIN' && user.role !== 'GESTIONNAIRE_STOCK') {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      )
    }

    const body = await request.json()
    console.log('Données reçues pour création utilisateur:', body)
    
    const { 
      firstName, 
      lastName, 
      email, 
      password, 
      role, 
      address, 
      phone, 
      boutiqueId,
      // Champs spécifiques aux livreurs
      licenseNumber,
      vehicleType,
      vehiclePlate,
      deliveryZoneIds // Zones de livraison pour les livreurs
    } = body

    // Validation des champs requis
    if (!firstName || !lastName || !email || !password || !role) {
      return NextResponse.json(
        { error: 'Tous les champs obligatoires doivent être remplis' },
        { status: 400 }
      )
    }

    // Les gestionnaires de stock ne peuvent créer que des gestionnaires de boutique ou des livreurs
    if (user.role === 'GESTIONNAIRE_STOCK' && role !== 'GESTIONNAIRE_BOUTIQUE' && role !== 'LIVREUR') {
      return NextResponse.json(
        { error: 'Vous ne pouvez créer que des gestionnaires de boutique ou des livreurs' },
        { status: 403 }
      )
    }

    // Vérifier si l'email existe déjà
    const existingUser = await mongoClient.users.findOne(buildOrganizationFilter(user, { email }))

    if (existingUser) {
      return NextResponse.json(
        { error: 'Un utilisateur avec cet email existe déjà' },
        { status: 400 }
      )
    }

    // Hasher le mot de passe
    const hashedPassword = await bcrypt.hash(password, 12)

    // Traiter les zones de livraison pour les livreurs
    let deliveryZoneObjectIds: ObjectId[] | undefined = undefined
    if (role === UserRole.LIVREUR && deliveryZoneIds && Array.isArray(deliveryZoneIds) && deliveryZoneIds.length > 0) {
      // Convertir les IDs de zones en ObjectId
      deliveryZoneObjectIds = deliveryZoneIds
        .filter((id: string) => id && id.trim() !== '')
        .map((id: string) => new ObjectId(id))
      
      // Vérifier que toutes les zones existent et appartiennent à la boutique du livreur
      if (deliveryZoneObjectIds.length > 0 && boutiqueId) {
        const boutiqueObjectId = new ObjectId(boutiqueId)
        const zones = await mongoClient.deliveryZones.find({
          _id: { $in: deliveryZoneObjectIds }
        }).toArray()
        
        if (zones.length !== deliveryZoneObjectIds.length) {
          return NextResponse.json(
            { error: 'Certaines zones de livraison sont introuvables' },
            { status: 400 }
          )
        }
        
        // Vérifier que toutes les zones appartiennent à la boutique du livreur
        const invalidZones = zones.filter(zone => 
          zone.boutiqueId.toString() !== boutiqueObjectId.toString()
        )
        
        if (invalidZones.length > 0) {
          return NextResponse.json(
            { error: 'Certaines zones n\'appartiennent pas à la boutique sélectionnée' },
            { status: 400 }
          )
        }
      }
    }

    // Créer l'utilisateur
    const userData: any = attachOrganization(user, {
      _id: new ObjectId(),
      email,
      password: hashedPassword,
      firstName,
      lastName,
      phone: phone || null,
      role: role as UserRole,
      // Les admins et gestionnaires de stock peuvent ne pas avoir de boutique assignée
      boutiqueId: (role === UserRole.ADMIN || role === UserRole.GESTIONNAIRE_STOCK) ? undefined : (boutiqueId ? new ObjectId(boutiqueId) : undefined),
      // Champs spécifiques aux livreurs (seulement si le rôle est LIVREUR)
      licenseNumber: role === UserRole.LIVREUR ? (licenseNumber || null) : null,
      vehicleType: role === UserRole.LIVREUR ? (vehicleType || null) : null,
      vehiclePlate: role === UserRole.LIVREUR ? (vehiclePlate || null) : null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    })

    // Ajouter les zones de livraison pour les livreurs
    if (deliveryZoneObjectIds && deliveryZoneObjectIds.length > 0) {
      userData.deliveryZoneIds = deliveryZoneObjectIds
    }

    const result = await mongoClient.users.insertOne(userData)

    console.log('Utilisateur créé avec succès:', result.insertedId.toString())

    // Retourner les données utilisateur (sans le mot de passe)
    const userResponse: any = {
      _id: result.insertedId.toString(),
      email: userData.email,
      firstName: userData.firstName,
      lastName: userData.lastName,
      phone: userData.phone,
      role: userData.role,
      boutiqueId: userData.boutiqueId?.toString() || null,
      licenseNumber: userData.licenseNumber,
      vehicleType: userData.vehicleType,
      vehiclePlate: userData.vehiclePlate,
      isActive: userData.isActive,
      createdAt: userData.createdAt,
      updatedAt: userData.updatedAt
    }

    // Ajouter les zones de livraison si présentes
    if (userData.deliveryZoneIds && userData.deliveryZoneIds.length > 0) {
      userResponse.deliveryZoneIds = userData.deliveryZoneIds.map((id: ObjectId) => id.toString())
    }

    return NextResponse.json({
      message: 'Utilisateur créé avec succès',
      user: userResponse
    }, { status: 201 })

  } catch (error: any) {
    console.error('Erreur lors de la création de l\'utilisateur:', error)
    console.error('Stack trace:', error instanceof Error ? error.stack : 'No stack trace')
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur interne du serveur', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const role = searchParams.get('role')
    let boutiqueId = searchParams.get('boutiqueId')

    console.log('📋 GET /api/users - Rôle utilisateur:', user.role, '- Rôle demandé:', role, '- Boutique ID user:', user.boutiqueId, '- Boutique ID param:', boutiqueId)

    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' || user.role === 'CAISSIERE_BOUTIQUE') {
      if (!user.boutiqueId) {
        return NextResponse.json({ error: 'Aucune boutique associée' }, { status: 400 })
      }
      // Forcer le filtre sur la boutique de l'utilisateur
      if (boutiqueId && boutiqueId !== user.boutiqueId) {
        return NextResponse.json({ error: 'Accès non autorisé à cette boutique' }, { status: 403 })
      }
      boutiqueId = user.boutiqueId
    } else if (user.role === 'LIVREUR') {
      // Les livreurs ne voient que leur propre profil
      return NextResponse.json([{
        _id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: null,
        role: user.role,
        isActive: true,
        licenseNumber: null,
        vehicleType: null,
        vehiclePlate: null,
        boutique: user.boutiqueId ? {
          _id: user.boutiqueId,
          name: 'Boutique associée'
        } : null,
        createdAt: new Date(),
        updatedAt: new Date()
      }])
    }

    // Construire les conditions de filtrage
    let filter: any = buildOrganizationFilter(user)

    if (role) {
      filter.role = role
    }

    if (boutiqueId) {
      filter.boutiqueId = new ObjectId(boutiqueId)
    } else if (role === 'LIVREUR' && (user.role === 'GESTIONNAIRE_BOUTIQUE' || user.role === 'CAISSIERE_BOUTIQUE')) {
      // Sécurité supplémentaire : s'assurer que les gestionnaires ne voient que leurs livreurs
      filter.boutiqueId = new ObjectId(user.boutiqueId!)
    }

    console.log('🔍 Filtre appliqué:', filter)
    const users = await mongoClient.users.find(filter).sort({ createdAt: -1 }).toArray()
    console.log('👥 Utilisateurs trouvés:', users.length)
    
    // Vérification supplémentaire : s'assurer que tous les utilisateurs appartiennent à la même organisation
    // (au cas où certains n'auraient pas d'organizationId dans la base)
    const filteredUsers = users.filter(u => {
      if (!user.organizationId) {
        // Si l'utilisateur qui fait la requête n'a pas d'organizationId, on ne filtre pas
        return true
      }
      // S'assurer que l'utilisateur a le même organizationId que celui qui fait la requête
      const userOrgId = u.organizationId?.toString()
      const requesterOrgId = user.organizationId.toString()
      return userOrgId === requesterOrgId
    })
    console.log('👥 Utilisateurs après filtrage organisation:', filteredUsers.length)

    // Transformer les données pour inclure les informations de boutique si nécessaire
    const usersWithBoutique = await Promise.all(
      filteredUsers.map(async (userData) => {
        let boutique = null
        if (userData.boutiqueId) {
          // S'assurer que la boutique appartient à la même organisation que l'utilisateur qui fait la requête
          const boutiqueFilter = buildOrganizationFilter(user, { _id: userData.boutiqueId })
          boutique = await mongoClient.boutiques.findOne(boutiqueFilter)
        }
        
        return {
          _id: userData._id.toString(),
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          phone: userData.phone,
          role: userData.role,
          isActive: userData.isActive,
          licenseNumber: userData.licenseNumber,
          vehicleType: userData.vehicleType,
          vehiclePlate: userData.vehiclePlate,
          boutique: boutique ? {
            _id: boutique._id.toString(),
            name: boutique.name
          } : null,
          createdAt: userData.createdAt,
          updatedAt: userData.updatedAt
        }
      })
    )

    console.log('✅ Utilisateurs avec boutique:', usersWithBoutique.length)
    return NextResponse.json(usersWithBoutique)
  } catch (error: any) {
    console.error('Erreur lors de la récupération des utilisateurs:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des utilisateurs' },
      { status: 500 }
    )
  }
}