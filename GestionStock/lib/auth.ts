import { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';
import mongoClient from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export interface AuthenticatedUser {
  id: string
  email: string
  firstName: string
  lastName: string
  role: string
  boutiqueId?: string
  boutique?: {
    id: string
    name: string
  }
  organizationId?: string
}

export async function getAuthenticatedUser(request: NextRequest): Promise<AuthenticatedUser | null> {
  try {
    await mongoClient.connect()
    
    // Essayer d'abord l'en-tête Authorization
    let token = null
    const authHeader = request.headers.get('authorization')
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7)
    } else {
      // Sinon, essayer les cookies
      const cookies = request.cookies.get('auth_token')
      if (cookies) {
        token = cookies.value
      }
    }
    
    if (!token) {
      return null
    }
    
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any
      
      const user = await mongoClient.users.findOne({ _id: new ObjectId(decoded.userId) })

      if (!user || !user.isActive) {
        return null
      }

      // Récupérer la boutique si nécessaire
      let boutique = null
      if (user.boutiqueId) {
        boutique = await mongoClient.boutiques.findOne({ _id: new ObjectId(user.boutiqueId) })
      }

      return {
        id: user._id.toString(),
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        organizationId: user.organizationId?.toString(),
        boutiqueId: user.boutiqueId?.toString(),
        boutique: boutique ? {
          id: boutique._id.toString(),
          name: boutique.name
        } : undefined
      }
    } catch (jwtError) {
      return null
    }
  } catch (error) {
    console.error('Erreur lors de la vérification du token:', error)
    return null
  }
}

export async function requireAuth(request: NextRequest): Promise<AuthenticatedUser> {
  const user = await getAuthenticatedUser(request)
  if (!user) {
    throw new Error('Non autorisé')
  }
  return user
}
