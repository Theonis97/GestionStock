import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server'

// Routes publiques (accessibles sans authentification)
const publicRoutes = [
  '/',
  '/login',
  '/register',
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/send-otp',
  '/api/auth/register-tenant',
  '/api/public/metrics', // Métriques publiques pour la landing page
  '/boutiques',
  '/boutiques/',
  '/api/whatsapp'
]

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  console.log('🔍 Middleware - Pathname:', pathname)

  // Vérifier si c'est une route publique
  const isPublicRoute = publicRoutes.some(route => {
    // Match exact ou route qui commence par le pattern
    const matches = pathname === route || pathname.startsWith(route + '/')
    console.log(`  Route: ${route} -> Match: ${matches}`)
    return matches
  }) || pathname.startsWith('/api/public/') // Toutes les routes /api/public/* sont publiques

  console.log('🔓 Route publique:', isPublicRoute)

  if (isPublicRoute) {
    console.log('✅ Route publique autorisée')
    return NextResponse.next()
  }

  // Pour les routes API, vérifier le token d'authentification
  if (pathname.startsWith('/api/')) {
    const token = request.cookies.get('auth_token')?.value || 
                  request.headers.get('authorization')?.replace('Bearer ', '')

    if (!token) {
      // Pour les API, retourner une erreur 401 au lieu de rediriger
      return NextResponse.json(
        { error: 'Non autorisé' },
        { status: 401 }
      )
    }
  } else {
    // Pour les pages, vérifier le token et rediriger si nécessaire
    const token = request.cookies.get('auth_token')?.value || 
                  request.headers.get('authorization')?.replace('Bearer ', '')

    if (!token) {
      // Rediriger vers la page de connexion
      const loginUrl = new URL('/login', request.url)
      return NextResponse.redirect(loginUrl)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
}