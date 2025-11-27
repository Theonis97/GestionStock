"use client"
import React, { useState } from 'react'
import { useAuth } from '../contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { Eye, EyeOff, LogIn, UserPlus } from 'lucide-react';
const LoginPage = () => {
  const [isLogin, setIsLogin] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    role: 'ADMIN'
  })

  const { login, register } = useAuth()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      let success = false

      if (isLogin) {
        success = await login(formData.email, formData.password)
        if (success) {
          toast.success('Connexion réussie !')
          router.push('/')
        } else {
          toast.error('Email ou mot de passe incorrect')
        }
      } else {
        success = await register({
          email: formData.email,
          password: formData.password,
          firstName: formData.firstName,
          lastName: formData.lastName,
          role: 'ADMIN' // Le premier utilisateur sera toujours admin
        })
        if (success) {
          toast.success('Inscription réussie !')
          router.push('/')
        } else {
          toast.error('Erreur lors de l\'inscription')
        }
      }
    } catch (error) {
      toast.error('Une erreur est survenue')
    } finally {
      setLoading(false)
    }
  }

  const switchMode = () => {
    setIsLogin(!isLogin)
    setFormData({
      email: '',
      password: '',
      firstName: '',
      lastName: '',
      role: 'ADMIN'
    })
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-4">
      <div className="card bg-white shadow-2xl w-full max-w-md border border-gray-200">
        <div className="card-body p-8">
          {/* Logo */}
          <div className="flex items-center justify-center mb-6">
            <div className="p-3 bg-blue-600 rounded-full">
              <img src="/placeholder-product.svg" alt="Logo" className="w-12 h-12" />
            </div>
          </div>
          
          <h1 className="text-2xl font-bold text-center mb-2 text-gray-900">
            {isLogin ? 'Connexion' : 'Inscription'}
          </h1>
          
          <p className="text-center text-gray-600 mb-6">
            {isLogin 
              ? 'Connectez-vous à votre compte' 
              : 'Créez le premier compte administrateur'
            }
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="form-control">
                    <label className="label pb-2">
                      <span className="label-text font-medium text-gray-700">Prénom</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Prénom"
                      className="input input-bordered w-full px-4 py-3 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-gray-900"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-control">
                    <label className="label pb-2">
                      <span className="label-text font-medium text-gray-700">Nom</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Nom"
                      className="input input-bordered w-full px-4 py-3 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-gray-900"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      required
                    />
                  </div>
                </div>
              </>
            )}

            <div className="form-control">
              <label className="label pb-2">
                <span className="label-text font-medium text-gray-700">Email</span>
              </label>
              <input
                type="email"
                placeholder="votre@email.com"
                className="input input-bordered w-full px-4 py-3 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-gray-900"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>

            <div className="form-control">
              <label className="label pb-2">
                <span className="label-text font-medium text-gray-700">Mot de passe</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Mot de passe"
                  className="input input-bordered w-full px-4 py-3 pr-12 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-gray-900"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="form-control mt-6">
              <button
                type="submit"
                className="btn w-full bg-blue-600 hover:bg-blue-700 text-white border-none rounded-lg py-3 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={loading}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="loading loading-spinner loading-sm"></span>
                    {isLogin ? 'Connexion...' : 'Inscription...'}
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    {isLogin ? <LogIn className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                    {isLogin ? 'Se connecter' : 'S\'inscrire'}
                  </span>
                )}
              </button>
            </div>
          </form>

          <div className="divider text-gray-400 my-6">OU</div>

          <div className="text-center">
            <button
              type="button"
              className="btn btn-ghost text-gray-700 hover:text-blue-600"
              onClick={switchMode}
            >
              {isLogin 
                ? 'Pas encore de compte ? S\'inscrire' 
                : 'Déjà un compte ? Se connecter'
              }
            </button>
          </div>

          {isLogin && (
            <div className="alert bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
              <div className="text-sm text-blue-800">
                <strong>Première connexion ?</strong><br />
                Cliquez sur "S'inscrire" pour créer le premier compte administrateur.
                Les autres utilisateurs seront ajoutés par l'admin.
              </div>
            </div>
          )}
          
          {!isLogin && (
            <div className="alert bg-green-50 border border-green-200 rounded-lg p-4 mt-4">
              <div className="text-sm text-green-800">
                <strong>Premier utilisateur ?</strong><br />
                Vous deviendrez automatiquement administrateur du système.
                Vous pourrez ensuite ajouter d'autres utilisateurs.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default LoginPage