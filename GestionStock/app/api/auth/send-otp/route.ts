import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'

const OTP_EXPIRATION_MINUTES = 5
const RESEND_COOLDOWN_SECONDS = 60

const sanitizePhone = (phone: string) =>
  phone
    .replace(/[^0-9+]/g, '')
    .replace(/^00/, '+')
    .trim()

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const rawPhone = body?.phone

    if (!rawPhone || typeof rawPhone !== 'string') {
      return NextResponse.json({ error: 'Numéro de téléphone requis' }, { status: 400 })
    }

    const phone = sanitizePhone(rawPhone)

    if (phone.length < 8) {
      return NextResponse.json({ error: 'Numéro de téléphone invalide' }, { status: 400 })
    }

    await mongoClient.connect()

    const now = new Date()
    const existingOtp = await mongoClient.phoneOtps.findOne({ phone })

    if (
      existingOtp?.lastSentAt &&
      now.getTime() - new Date(existingOtp.lastSentAt).getTime() < RESEND_COOLDOWN_SECONDS * 1000
    ) {
      return NextResponse.json(
        { error: 'Veuillez patienter avant de redemander un code.' },
        { status: 429 }
      )
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString()
    const expiresAt = new Date(now.getTime() + OTP_EXPIRATION_MINUTES * 60 * 1000)

    await mongoClient.phoneOtps.updateOne(
      { phone },
      {
        $set: {
          code,
          attempts: 0,
          createdAt: existingOtp?.createdAt || now,
          expiresAt,
          lastSentAt: now
        }
      },
      { upsert: true }
    )

    console.log(`📲 OTP envoyé à ${phone}: ${code}`)

    return NextResponse.json({
      message: 'Code OTP envoyé au numéro indiqué.',
      debugCode: process.env.NODE_ENV !== 'production' ? code : undefined
    })
  } catch (error) {
    console.error('❌ Erreur envoi OTP:', error)
    return NextResponse.json({ error: 'Impossible d’envoyer le code OTP.' }, { status: 500 })
  }
}

