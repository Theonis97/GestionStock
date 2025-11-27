"use client"
import React, { createContext, useContext, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation';
interface User {
  _id: string
  email: string
  firstName: string
  lastName: string
  role: string
  boutiqueId?: string
  organizationId?: string
  organizationName?: string
}

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<boolean>
  register: (userData: RegisterData) => Promise<boolean>
  logout: () => void
  loading: boolean
  authenticatedFetch: (url: string, options?: RequestInit) => Promise<Response>
}

interface RegisterData {
  email: string
  password: string
  firstName: string
  lastName: string
  role: string
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    // Vérifier si l'utilisateur est connecté au chargement
    const checkAuth = async () => {
      try {
        const token = localStorage.getItem('auth_token')
        if (token) {
          const response = await fetch('/api/auth/me', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          })
          if (response.ok) {
            const userData = await response.json()
            console.log('👤 User data from /api/auth/me:', userData)
            console.log('🏢 Organization name:', userData.organizationName)
            setUser(userData)
            // S'assurer que le cookie est présent
            document.cookie = `auth_token=${token}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`
          } else {
            localStorage.removeItem('auth_token')
            document.cookie = 'auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'
          }
        }
      } catch (error) {
        console.error('Erreur lors de la vérification de l\'authentification:', error)
        localStorage.removeItem('auth_token')
        document.cookie = 'auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [])

  // Fonction pour faire des requêtes authentifiées
  const authenticatedFetch = async (url: string, options: RequestInit = {}) => {
    try {
      const token = localStorage.getItem('auth_token')
      
      // S'assurer que l'URL est valide
      if (!url || typeof url !== 'string') {
        throw new Error(`URL invalide: ${url}`)
      }

      // S'assurer que l'URL est relative ou absolue valide
      const finalUrl = url.startsWith('http') ? url : url.startsWith('/') ? url : `/${url}`

      const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...(options.headers as HeadersInit || {})
      }

      if (token) {
        headers['Authorization'] = `Bearer ${token}`
        // Log uniquement pour les URLs de debug (désactivé par défaut)
        if (url.includes('map-orders')) {
          console.log('🔐 authenticatedFetch - Token présent:', token.substring(0, 20) + '...')
        }
      } else {
        console.warn('⚠️ authenticatedFetch - Aucun token trouvé dans localStorage')
      }

      const fetchOptions: RequestInit = {
        ...options,
        headers
      }

      const response = await fetch(finalUrl, fetchOptions)
      
      // Vérifier si la réponse est valide
      if (!response) {
        throw new Error(`Aucune réponse du serveur pour ${finalUrl}`)
      }
      
      return response
    } catch (error) {
      console.error('❌ Erreur dans authenticatedFetch:', error)
      console.error('   URL:', url)
      console.error('   Options:', options)
      
      // Si c'est une erreur de réseau (fetch failed), fournir un message clair
      if (error instanceof TypeError) {
        if (error.message.includes('fetch') || error.message.includes('Failed to fetch')) {
          const errorMessage = `Erreur de connexion réseau: Impossible d'atteindre ${url}. 
          
Vérifiez que:
- Le serveur Next.js est démarré (npm run dev)
- L'URL est correcte
- Il n'y a pas de problème de réseau/CORS`
          
          console.error(errorMessage)
          throw new Error(errorMessage)
        }
      }
      
      // Pour les autres erreurs, rethrow avec le message original
      throw error
    }
  }

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      console.log('🔐 Tentative de connexion pour:', email)
      
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      console.log('📡 Statut de la réponse:', response.status)

      if (response.ok) {
        const data = await response.json()
        console.log('✅ Connexion réussie pour:', data.user.email)
        console.log('🏢 Organization name from login:', data.user.organizationName)
        localStorage.setItem('auth_token', data.token)
        // Stocker aussi dans les cookies pour le middleware
        document.cookie = `auth_token=${data.token}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`
        setUser(data.user)
        return true
      } else {
        const errorText = await response.text()
        console.log('❌ Erreur de connexion:', response.status, errorText)
      }
      return false
    } catch (error) {
      console.error('❌ Erreur lors de la connexion:', error)
      return false
    }
  }

  const register = async (userData: RegisterData): Promise<boolean> => {
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      })

      if (response.ok) {
        const data = await response.json()
        localStorage.setItem('auth_token', data.token)
        // Stocker aussi dans les cookies pour le middleware
        document.cookie = `auth_token=${data.token}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`
        setUser(data.user)
        return true
      }
      return false
    } catch (error) {
      console.error('Erreur lors de l\'inscription:', error)
      return false
    }
  }

  const logout = () => {
    try {
      // Récupérer le rôle avant de supprimer l'utilisateur
      const userRole = user?.role
      
      // Supprimer le token du localStorage
      localStorage.removeItem('auth_token')
      
      // Supprimer le cookie
      document.cookie = 'auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'
      
      // Réinitialiser l'état utilisateur
      setUser(null)
      
      // Redirection selon le rôle
      // Admin → page d'accueil (landing), autres → page de connexion
      const redirectPath = userRole === 'ADMIN' ? '/' : '/login'
      window.location.href = redirectPath
      
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error)
      // En cas d'erreur, rediriger vers login par défaut
      window.location.href = '/login'
    }
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading, authenticatedFetch }}>
      {children}
    </AuthContext.Provider>
  )
}
