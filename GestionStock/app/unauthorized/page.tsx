"use client"
import { useAuth } from '../contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { Shield, ArrowLeft } from 'lucide-react';
const UnauthorizedPage = () => {
  const { user, logout } = useAuth()
  const router = useRouter()

  return (
    <div className="min-h-screen bg-gradient-to-br from-error to-error/80 flex items-center justify-center p-4">
      <div className="card bg-base-100 shadow-2xl w-full max-w-md">
        <div className="card-body text-center">
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-error/20 rounded-full">
              <Shield className="w-16 h-16 text-error" />
            </div>
          </div>
          
          <h1 className="text-2xl font-bold text-error mb-4">
            Accès Refusé
          </h1>
          
          <p className="text-base-content/70 mb-6">
            Vous n'avez pas les permissions nécessaires pour accéder à cette page.
          </p>

          {user && (
            <div className="alert alert-info mb-6">
              <div className="text-sm">
                <strong>Rôle actuel :</strong> {user.role}<br />
                <strong>Email :</strong> {user.email}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <button
              onClick={() => router.push('/')}
              className="btn btn-primary w-full"
            >
              <ArrowLeft className="w-4 h-4" />
              Retour à l'accueil
            </button>
            
            <button
              onClick={logout}
              className="btn btn-ghost w-full"
            >
              Se connecter avec un autre compte
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default UnauthorizedPage
