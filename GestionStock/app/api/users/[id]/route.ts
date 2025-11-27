import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb'
import { UserRole } from '@/lib/models';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    
    // Vérifier les permissions
    if (user.role !== 'ADMIN' && user.id !== id) {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      )
    }

    const targetUser = await mongoClient.users.findOne({ _id: new ObjectId(id) })

    if (!targetUser) {
      return NextResponse.json(
        { error: 'Utilisateur non trouvé' },
        { status: 404 }
      )
    }

    // Récupérer les informations de boutique si nécessaire
    let boutique = null
    if (targetUser.boutiqueId) {
      boutique = await mongoClient.boutiques.findOne({ _id: targetUser.boutiqueId })
    }

    const userResponse = {
      _id: targetUser._id.toString(),
      email: targetUser.email,
      firstName: targetUser.firstName,
      lastName: targetUser.lastName,
      phone: targetUser.phone,
      role: targetUser.role,
      isActive: targetUser.isActive,
      licenseNumber: targetUser.licenseNumber,
      vehicleType: targetUser.vehicleType,
      vehiclePlate: targetUser.vehiclePlate,
      currentBalance: targetUser.currentBalance || 0,
      boutique: boutique ? {
        _id: boutique._id.toString(),
        name: boutique.name
      } : null,
      createdAt: targetUser.createdAt,
      updatedAt: targetUser.updatedAt
    }

    return NextResponse.json(userResponse)
  } catch (error: any) {
    console.error('Erreur lors de la récupération de l\'utilisateur:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération de l\'utilisateur' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    const body = await request.json()
    const { firstName, lastName, phone, role, boutiqueId, isActive } = body

    // Vérifier les permissions
    if (user.role !== 'ADMIN' && user.id !== id) {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      )
    }

    // Vérifier que l'utilisateur existe
    const existingUser = await mongoClient.users.findOne({ _id: new ObjectId(id) })
    if (!existingUser) {
      return NextResponse.json(
        { error: 'Utilisateur non trouvé' },
        { status: 404 }
      )
    }

    // Préparer les données de mise à jour
    const updateData: any = {
      updatedAt: new Date()
    }

    if (firstName !== undefined) updateData.firstName = firstName
    if (lastName !== undefined) updateData.lastName = lastName
    if (phone !== undefined) updateData.phone = phone
    if (role !== undefined) updateData.role = role as UserRole
    if (boutiqueId !== undefined) updateData.boutiqueId = boutiqueId ? new ObjectId(boutiqueId) : null
    if (isActive !== undefined) updateData.isActive = isActive

    // Mettre à jour l'utilisateur
    await mongoClient.users.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    )

    // Récupérer l'utilisateur mis à jour avec les informations de boutique
    const updatedUser = await mongoClient.users.findOne({ _id: new ObjectId(id) })
    let boutique = null
    if (updatedUser?.boutiqueId) {
      boutique = await mongoClient.boutiques.findOne({ _id: updatedUser.boutiqueId })
    }

    const userResponse = {
      _id: updatedUser?._id.toString(),
      email: updatedUser?.email,
      firstName: updatedUser?.firstName,
      lastName: updatedUser?.lastName,
      phone: updatedUser?.phone,
      role: updatedUser?.role,
      isActive: updatedUser?.isActive,
      licenseNumber: updatedUser?.licenseNumber,
      vehicleType: updatedUser?.vehicleType,
      vehiclePlate: updatedUser?.vehiclePlate,
      boutique: boutique ? {
        _id: boutique._id.toString(),
        name: boutique.name
      } : null,
      createdAt: updatedUser?.createdAt,
      updatedAt: updatedUser?.updatedAt
    }

    return NextResponse.json(userResponse)
  } catch (error: any) {
    console.error('Erreur lors de la mise à jour de l\'utilisateur:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour de l\'utilisateur' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params

    // Vérifier les permissions - seuls les admins peuvent supprimer des utilisateurs
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      )
    }

    // Vérifier que l'utilisateur existe
    const existingUser = await mongoClient.users.findOne({ _id: new ObjectId(id) })
    if (!existingUser) {
      return NextResponse.json(
        { error: 'Utilisateur non trouvé' },
        { status: 404 }
      )
    }

    // Empêcher la suppression de son propre compte
    if (user.id === id) {
      return NextResponse.json(
        { error: 'Impossible de supprimer votre propre compte' },
        { status: 400 }
      )
    }

    await mongoClient.users.deleteOne({ _id: new ObjectId(id) })

    return NextResponse.json({ message: 'Utilisateur supprimé avec succès' })
  } catch (error: any) {
    console.error('Erreur lors de la suppression de l\'utilisateur:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la suppression de l\'utilisateur' },
      { status: 500 }
    )
  }
}
