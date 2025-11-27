"use client"
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
export default function LogoutPage() {
  const router = useRouter()

  useEffect(() => {
    // Récupérer le rôle depuis le token avant de le supprimer
    let userRole: string | null = null
    const token = localStorage.getItem('auth_token')
    if (token) {
      try {
        // Décoder le token JWT pour récupérer le rôle
        const payload = JSON.parse(atob(token.split('.')[1]))
        userRole = payload.role
      } catch (error) {
        console.error('Erreur lors du décodage du token:', error)
      }
    }
    
    // Supprimer le token
    localStorage.removeItem('auth_token')
    document.cookie = 'auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'
    
    // Redirection selon le rôle
    // Admin → page d'accueil (landing), autres → page de connexion
    const redirectPath = userRole === 'ADMIN' ? '/' : '/login'
    router.push(redirectPath)
  }, [router])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Déconnexion en cours...</p>
      </div>
    </div>
  )
}
