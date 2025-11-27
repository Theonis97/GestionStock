import { NextRequest, NextResponse } from 'next/server'
import { ObjectId } from 'mongodb'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import mongoClient from '@/lib/mongodb'
import { UserRole } from '@/lib/models'

type RegisterTenantPayload = {
  admin: {
    firstName: string
    lastName: string
    email: string
    phone: string
    password: string
  }
  entreprise: {
    name: string
    industry?: string
    address?: string
    city?: string
    country?: string
    currency?: string
    timezone?: string
  }
  preferences: {
    lowStockThreshold?: number
    commissionTemplate?: string
    modules?: string[]
  }
  otpCode: string
}

const validatePayload = (payload: RegisterTenantPayload) => {
  if (!payload?.admin || !payload?.entreprise || !payload?.otpCode) {
    return 'Payload incomplet'
  }

  const { admin, entreprise, otpCode } = payload

  if (!admin.firstName || !admin.lastName || !admin.email || !admin.phone || !admin.password) {
    return 'Les informations administrateur sont incomplètes.'
  }

  if (!entreprise.name) {
    return 'Le nom de l\'entreprise est requis.'
  }

  if (!otpCode || otpCode.length !== 6) {
    return 'Code OTP invalide.'
  }

  return null
}

export async function POST(request: NextRequest) {
  try {
    const payload: RegisterTenantPayload = await request.json()
    const validationError = validatePayload(payload)

    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 })
    }

    await mongoClient.connect()

    const { admin, entreprise, preferences, otpCode } = payload
    const phoneOtp = await mongoClient.phoneOtps.findOne({ phone: admin.phone })

    if (!phoneOtp) {
      return NextResponse.json({ error: 'Aucun code OTP trouvé pour ce numéro.' }, { status: 400 })
    }

    if (phoneOtp.expiresAt < new Date()) {
      await mongoClient.phoneOtps.deleteOne({ _id: phoneOtp._id })
      return NextResponse.json({ error: 'Le code OTP a expiré.' }, { status: 400 })
    }

    if (phoneOtp.code !== otpCode) {
      const attempts = (phoneOtp.attempts || 0) + 1
      await mongoClient.phoneOtps.updateOne(
        { _id: phoneOtp._id },
        { $set: { attempts } }
      )
      if (attempts >= 5) {
        await mongoClient.phoneOtps.deleteOne({ _id: phoneOtp._id })
        return NextResponse.json({ error: 'Trop de tentatives. Veuillez redemander un code.' }, { status: 429 })
      }
      return NextResponse.json({ error: 'Code OTP incorrect.' }, { status: 400 })
    }

    const existingUser = await mongoClient.users.findOne({ email: admin.email })
    if (existingUser) {
      return NextResponse.json({ error: 'Un compte existe déjà avec cet email.' }, { status: 409 })
    }

    const hashedPassword = await bcrypt.hash(admin.password, 12)
    const organizationId = new ObjectId()
    const userId = new ObjectId()
    const now = new Date()

    const defaultPreferences = {
      lowStockThreshold: preferences?.lowStockThreshold ?? 10,
      commissionTemplate: preferences?.commissionTemplate ?? 'default-tier',
      modules: preferences?.modules ?? ['stock', 'delivery', 'cashier']
    }

    const organizationData = {
      _id: organizationId,
      name: entreprise.name,
      contactEmail: admin.email,
      contactPhone: admin.phone,
      ownerId: userId,
      boutiqueIds: [], // Aucune boutique créée à l'inscription
      settings: defaultPreferences,
      createdAt: now,
      updatedAt: now
    }

    const userData = {
      _id: userId,
      email: admin.email,
      password: hashedPassword,
      firstName: admin.firstName,
      lastName: admin.lastName,
      phone: admin.phone,
      role: UserRole.ADMIN,
      isActive: true,
      organizationId,
      boutiqueId: undefined, // Pas de boutique assignée à l'inscription
      createdAt: now,
      updatedAt: now
    }

    await Promise.all([
      mongoClient.organizations.insertOne(organizationData),
      mongoClient.users.insertOne(userData),
      mongoClient.phoneOtps.deleteOne({ _id: phoneOtp._id })
    ])

    const token = jwt.sign(
      {
        userId: userId.toString(),
        email: userData.email,
        role: userData.role,
        organizationId: organizationId.toString()
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    )

    return NextResponse.json(
      {
        message: 'Entreprise créée avec succès. Vous pouvez maintenant créer vos boutiques depuis votre interface.',
        token,
        user: {
          _id: userId.toString(),
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          role: userData.role,
          organizationId: organizationId.toString()
        }
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('❌ Erreur inscription tenant:', error)
    return NextResponse.json({ error: 'Impossible de créer l’espace multi-tenant.' }, { status: 500 })
  }
}

