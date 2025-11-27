import { NextRequest, NextResponse } from 'next/server'

// GET /api/whatsapp/test - Test simple pour vérifier que les routes WhatsApp fonctionnent
export async function GET(request: NextRequest) {
  return NextResponse.json({
    message: 'Endpoint WhatsApp fonctionne !',
    timestamp: new Date().toISOString(),
    headers: {
      'x-whatsapp-api-key': request.headers.get('x-whatsapp-api-key') || 'non fourni',
      'authorization': request.headers.get('authorization') || 'non fourni'
    }
  })
}

// POST /api/whatsapp/test - Test POST
export async function POST(request: NextRequest) {
  const body = await request.json()
  return NextResponse.json({
    message: 'POST WhatsApp fonctionne !',
    receivedData: body,
    timestamp: new Date().toISOString()
  })
}
