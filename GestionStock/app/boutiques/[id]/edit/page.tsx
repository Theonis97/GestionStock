"use client"
import React, { useEffect, useState, use } from 'react'
import Wrapper from '../../../components/Wrapper'
import { useAuth } from '../../../contexts/AuthContext';
import { Building2, ArrowLeft, Save, Trash2 } from 'lucide-react';
import Link from 'next/link'
import { toast } from 'react-toastify';
import { useRouter } from 'next/navigation';
interface Boutique {
  id: string
  name: string
  email: string
  address?: string
  phone?: string
  description?: string
  isActive: boolean
}

interface BoutiqueFormData {
  name: string
  email: string
  address: string
  phone: string
  description: string
  isActive: boolean
}

interface EditBoutiquePageProps {
  params: Promise<{
    id: string
  }>
}

const EditBoutiquePage = ({ params }: EditBoutiquePageProps) => {
  const { user } = useAuth()
  const resolvedParams = use(params)
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [boutiqueData, setBoutiqueData] = useState<Boutique | null>(null)
  const [formData, setFormData] = useState<BoutiqueFormData>({
    name: '',
    email: '',
    address: '',
    phone: '',
    description: '',
    isActive: true
  })

  const fetchBoutiqueData = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`/api/boutiques/${resolvedParams.id}`, {
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
      })
      if (response.ok) {
        const data = await response.json()
        setBoutiqueData(data)
        setFormData({
          name: data.name,
          email: data.email,
          address: data.address || '',
          phone: data.phone || '',
          description: data.description || '',
          isActive: data.isActive
        })
      } else {
        const errorData = await response.json()
        toast.error(errorData.error || 'Boutique non trouvée')
        router.push('/boutiques')
      }
    } catch (error) {
      console.error('Erreur lors du chargement de la boutique:', error)
      toast.error('Erreur lors du chargement')
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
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
    
    if (!formData.name || !formData.email) {
      toast.error('Le nom et l\'email sont obligatoires')
      return
    }

    setLoading(true)
    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`/api/boutiques/${resolvedParams.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify(formData)
      })

      if (response.ok) {
        toast.success('Boutique modifiée avec succès')
        router.push('/boutiques')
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
    const confirmDelete = confirm("Voulez-vous vraiment supprimer cette boutique ?")
    if (!confirmDelete) return

    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`/api/boutiques/${resolvedParams.id}`, {
        method: 'DELETE',
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
      })

      if (response.ok) {
        toast.success('Boutique supprimée avec succès')
        router.push('/boutiques')
      } else {
        toast.error('Erreur lors de la suppression')
      }
    } catch (error) {
      console.error('Erreur lors de la suppression:', error)
      toast.error('Erreur lors de la suppression')
    }
  }

  useEffect(() => {
    fetchBoutiqueData()
  }, [resolvedParams.id])

  if (!boutiqueData) {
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
        <Link href="/boutiques" className="btn btn-ghost btn-sm">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex items-center gap-3">
          <Building2 className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold">Modifier la Boutique</h1>
        </div>
      </div>

      <div className="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="form-control">
            <label className="label">
              <span className="label-text">Nom de la boutique *</span>
            </label>
            <input
              type="text"
              name="name"
              placeholder="Nom de la boutique"
              className="input input-bordered w-full"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Email *</span>
            </label>
            <input
              type="email"
              name="email"
              placeholder="email@exemple.com"
              className="input input-bordered w-full"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Adresse</span>
            </label>
            <input
              type="text"
              name="address"
              placeholder="Adresse complète"
              className="input input-bordered w-full"
              value={formData.address}
              onChange={handleChange}
            />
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
              <span className="label-text">Description</span>
            </label>
            <textarea
              name="description"
              placeholder="Description de la boutique"
              className="textarea textarea-bordered w-full h-24"
              value={formData.description}
              onChange={handleChange}
            />
          </div>

          <div className="form-control">
            <label className="label cursor-pointer">
              <span className="label-text">Boutique active</span>
              <input
                type="checkbox"
                name="isActive"
                className="toggle toggle-primary"
                checked={formData.isActive}
                onChange={handleChange}
              />
            </label>
            <label className="label">
              <span className="label-text-alt">Désactiver pour empêcher les dons vers cette boutique</span>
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
              <Trash2 className="w-4 h-4" />
              Supprimer
            </button>
            <Link href="/boutiques" className="btn btn-outline">
              Annuler
            </Link>
          </div>
        </form>
      </div>
    </Wrapper>
  )
}

export default EditBoutiquePage
