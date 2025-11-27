import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { ObjectId } from 'mongodb';
import { UserRole } from '@/lib/models';
export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    await mongoClient.connect()
    
    const body = await request.json()
    console.log('Données reçues:', body)
    
    const { email, password, firstName, lastName, role } = body

    if (!email || !password || !firstName || !lastName) {
      console.log('Champs manquants:', { email: !!email, password: !!password, firstName: !!firstName, lastName: !!lastName })
      return NextResponse.json(
        { error: 'Tous les champs sont requis' },
        { status: 400 }
      )
    }

    console.log('Données extraites:', { email, firstName, lastName, role })

    // Vérifier si l'email existe déjà
    const existingUser = await mongoClient.users.findOne({ email })

    if (existingUser) {
      return NextResponse.json(
        { error: 'Un utilisateur avec cet email existe déjà' },
        { status: 400 }
      )
    }

    // Vérifier s'il y a déjà un admin (seul le premier peut s'inscrire)
    const adminCount = await mongoClient.users.countDocuments({ role: UserRole.ADMIN })

    console.log('Nombre d\'admins existants:', adminCount)

    // Si c'est le premier utilisateur, forcer le rôle ADMIN
    const finalRole = adminCount === 0 ? UserRole.ADMIN : (role || UserRole.GESTIONNAIRE_BOUTIQUE)
    
    console.log('Rôle final assigné:', finalRole)

    // Hasher le mot de passe
    const hashedPassword = await bcrypt.hash(password, 12)

    // Créer l'utilisateur
    console.log('Création de l\'utilisateur avec les données:', {
      email,
      firstName,
      lastName,
      role: finalRole
    })
    
    const userData = {
      _id: new ObjectId(),
      email,
      password: hashedPassword,
      firstName,
      lastName,
      role: finalRole,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    }
    
    const result = await mongoClient.users.insertOne(userData)
    
    console.log('Utilisateur créé avec succès:', result.insertedId)

    // Générer le token JWT
    const token = jwt.sign(
      { 
        userId: result.insertedId.toString(), 
        email: userData.email, 
        role: userData.role 
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    )

    // Retourner les données utilisateur (sans le mot de passe)
    const userResponse = {
      _id: result.insertedId.toString(),
      email: userData.email,
      firstName: userData.firstName,
      lastName: userData.lastName,
      role: userData.role,
      isActive: userData.isActive,
      createdAt: userData.createdAt.toISOString(),
      updatedAt: userData.updatedAt.toISOString()
    }

    return NextResponse.json({
      token,
      user: userResponse
    }, { status: 201 })
  } catch (error) {
    console.error('Erreur lors de l\'inscription:', error)
    console.error('Stack trace:', error instanceof Error ? error.stack : 'No stack trace')
    return NextResponse.json(
      { error: 'Erreur interne du serveur', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}