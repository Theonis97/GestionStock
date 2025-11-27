import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { ObjectId } from 'mongodb'

export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email et mot de passe requis' },
        { status: 400 }
      )
    }

    // Trouver l'utilisateur
    const user = await mongoClient.users.findOne({ email })

    if (!user) {
      return NextResponse.json(
        { error: 'Email ou mot de passe incorrect' },
        { status: 401 }
      )
    }

    // Vérifier le mot de passe
    const isValidPassword = await bcrypt.compare(password, user.password)
    if (!isValidPassword) {
      return NextResponse.json(
        { error: 'Email ou mot de passe incorrect' },
        { status: 401 }
      )
    }

    // Vérifier si l'utilisateur est actif
    if (!user.isActive) {
      return NextResponse.json(
        { error: 'Compte désactivé' },
        { status: 401 }
      )
    }

    // Générer le token JWT
    const token = jwt.sign(
      { 
        userId: user._id.toString(), 
        email: user.email, 
        role: user.role,
        organizationId: user.organizationId?.toString(),
        boutiqueId: user.boutiqueId?.toString()
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    )

    // Récupérer le nom de l'organisation si l'utilisateur a un organizationId
    let organizationName = 'Intech Stock' // Valeur par défaut
    if (user.organizationId) {
      const organization = await mongoClient.organizations.findOne({ 
        _id: new ObjectId(user.organizationId) 
      })
      if (organization) {
        organizationName = organization.name
      }
    }

    // Retourner les données utilisateur (sans le mot de passe)
    const userResponse = {
      _id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      isActive: user.isActive,
      boutiqueId: user.boutiqueId?.toString(),
      organizationId: user.organizationId?.toString(),
      organizationName,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString()
    }

    return NextResponse.json({
      token,
      user: userResponse
    })
  } catch (error) {
    console.error('Erreur lors de la connexion:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}