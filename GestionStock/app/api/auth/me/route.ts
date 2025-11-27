import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb';
import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';

export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Token manquant' },
        { status: 401 }
      )
    }

    const token = authHeader.substring(7)
    
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any
      
      const user = await mongoClient.users.findOne({ _id: new ObjectId(decoded.userId) })

      if (!user || !user.isActive) {
        return NextResponse.json(
          { error: 'Utilisateur non trouvé ou inactif' },
          { status: 401 }
        )
      }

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
      
      return NextResponse.json(userResponse)
    } catch (jwtError) {
      return NextResponse.json(
        { error: 'Token invalide' },
        { status: 401 }
      )
    }
  } catch (error) {
    console.error('Erreur lors de la vérification du token:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}