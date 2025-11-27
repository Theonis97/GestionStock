"use client"
import React, { useEffect, useState, use } from 'react'
import Wrapper from '../../../components/Wrapper'
import { useAuth } from '../../../contexts/AuthContext';
import { Users, ArrowLeft, Save, UserX } from 'lucide-react';
import Link from 'next/link'
import { toast } from 'react-toastify';
import { useRouter } from 'next/navigation';
interface Boutique {
  id: string
  name: string
}

interface User {
  id: string
  clerkId: string
  email: string
  firstName: string
  lastName: string
  phone?: string
  role: string
  isActive: boolean
  boutique?: {
    id: string
    name: string
  }
}

interface UserFormData {
  firstName: string
  lastName: string
  phone: string
  role: string
  boutiqueId: string
  isActive: boolean
}

interface EditUserPageProps {
  params: Promise<{
    id: string
  }>
}

const EditUserPage = ({ params }: EditUserPageProps) => {
  const { user } = useAuth()
  const resolvedParams = use(params)
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [boutiques, setBoutiques] = useState<Boutique[]>([])
  const [userData, setUserData] = useState<User | null>(null)
  const [formData, setFormData] = useState<UserFormData>({
    firstName: '',
    lastName: '',
    phone: '',
    role: 'STOCK_MANAGER',
    boutiqueId: '',
    isActive: true
  })

  const fetchBoutiques = async () => {
    try {
      const response = await fetch('/api/boutiques')
      if (response.ok) {
        const data = await response.json()
        setBoutiques(data)
      }
    } catch (error) {
      console.error('Erreur lors du chargement des boutiques:', error)
    }
  }

  const fetchUserData = async () => {
    try {
      const response = await fetch(`/api/users/${resolvedParams.id}`)
      if (response.ok) {
        const data = await response.json()
        setUserData(data)
        setFormData({
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone || '',
          role: data.role,
          boutiqueId: data.boutique?.id || '',
          isActive: data.isActive
        })
      } else {
        toast.error('Utilisateur non trouvé')
        router.push('/users')
      }
    } catch (error) {
      console.error('Erreur lors du chargement de l\'utilisateur:', error)
      toast.error('Erreur lors du chargement')
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked
      setFormData({ ...formData, [name]: checked })
    } else {
      setFormData({ ...formData, [name]: value })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.firstName || !formData.lastName) {
      toast.error('Le prénom et le nom sont obligatoires')
      return
    }

    setLoading(true)
    try {
      const response = await fetch(`/api/users/${resolvedParams.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      })

      if (response.ok) {
        toast.success('Utilisateur modifié avec succès')
        router.push('/users')
      } else {
        const error = await response.json()
        toast.error(error.message || 'Erreur lors de la modification')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de la modification')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    const confirmDelete = confirm("Voulez-vous vraiment supprimer cet utilisateur ?")
    if (!confirmDelete) return

    try {
      const response = await fetch(`/api/users/${resolvedParams.id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        toast.success('Utilisateur supprimé avec succès')
        router.push('/users')
      } else {
        toast.error('Erreur lors de la suppression')
      }
    } catch (error) {
      console.error('Erreur lors de la suppression:', error)
      toast.error('Erreur lors de la suppression')
    }
  }

  useEffect(() => {
    fetchBoutiques()
    fetchUserData()
  }, [resolvedParams.id])

  if (!userData) {
    return (
      <Wrapper>
        <div className="flex justify-center items-center h-64">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      </Wrapper>
    )
  }

  return (
    <Wrapper>
      <div className="flex items-center gap-4 mb-6">
        <Link href="/users" className="btn btn-ghost btn-sm">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex items-center gap-3">
          <Users className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold">Modifier l'Utilisateur</h1>
        </div>
      </div>

      <div className="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="form-control">
              <label className="label">
                <span className="label-text">Prénom *</span>
              </label>
              <input
                type="text"
                name="firstName"
                placeholder="Prénom"
                className="input input-bordered w-full"
                value={formData.firstName}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Nom *</span>
              </label>
              <input
                type="text"
                name="lastName"
                placeholder="Nom"
                className="input input-bordered w-full"
                value={formData.lastName}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Email</span>
            </label>
            <input
              type="email"
              className="input input-bordered w-full"
              value={userData.email}
              disabled
            />
            <label className="label">
              <span className="label-text-alt">L'email ne peut pas être modifié</span>
            </label>
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Téléphone</span>
            </label>
            <input
              type="tel"
              name="phone"
              placeholder="+241 XX XX XX XX"
              className="input input-bordered w-full"
              value={formData.phone}
              onChange={handleChange}
            />
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Rôle *</span>
            </label>
            <select
              name="role"
              className="select select-bordered w-full"
              value={formData.role}
              onChange={handleChange}
              required
            >
              <option value="STOCK_MANAGER">Gestionnaire de Stock</option>
              <option value="DELIVERY_PERSON">Livreur</option>
              <option value="ADMIN">Administrateur</option>
            </select>
            <label className="label">
              <span className="label-text-alt">
                <strong>Gestionnaire de Stock:</strong> Gère les produits et le stock<br/>
                <strong>Livreur:</strong> Gère les livraisons<br/>
                <strong>Administrateur:</strong> Accès complet au système
              </span>
            </label>
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Boutique</span>
            </label>
            <select
              name="boutiqueId"
              className="select select-bordered w-full"
              value={formData.boutiqueId}
              onChange={handleChange}
            >
              <option value="">Sélectionner une boutique</option>
              {boutiques.map((boutique) => (
                <option key={boutique._id} value={boutique._id}>
                  {boutique.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-control">
            <label className="label cursor-pointer">
              <span className="label-text">Utilisateur actif</span>
              <input
                type="checkbox"
                name="isActive"
                className="toggle toggle-primary"
                checked={formData.isActive}
                onChange={handleChange}
              />
            </label>
            <label className="label">
              <span className="label-text-alt">Désactiver pour empêcher la connexion</span>
            </label>
          </div>

          <div className="flex gap-4">
            <button
              type="submit"
              className={`btn btn-primary ${loading ? 'loading' : ''}`}
              disabled={loading}
            >
              <Save className="w-4 h-4" />
              {loading ? 'Sauvegarde...' : 'Sauvegarder'}
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="btn btn-error"
            >
              <UserX className="w-4 h-4" />
              Supprimer
            </button>
            <Link href="/users" className="btn btn-outline">
              Annuler
            </Link>
          </div>
        </form>
      </div>
    </Wrapper>
  )
}

export default EditUserPage
