"use client"
import React, { useState } from 'react'
import Wrapper from '../../components/Wrapper'
import { useAuth } from '../../contexts/AuthContext';
import { Building2, ArrowLeft } from 'lucide-react';
import Link from 'next/link'
import { toast } from 'react-toastify';
import { useRouter } from 'next/navigation';
interface BoutiqueFormData {
  name: string
  email: string
  address: string
  phone: string
  boutiquePhone: string
  description: string
}

const NewBoutiquePage = () => {
  const { user } = useAuth()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState<BoutiqueFormData>({
    name: '',
    email: '',
    address: '',
    phone: '',
    boutiquePhone: '',
    description: ''
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData({ ...formData, [name]: value })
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
      const response = await fetch('/api/boutiques', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify(formData)
      })

      if (response.ok) {
        toast.success('Boutique créée avec succès')
        router.push('/boutiques')
      } else {
        const error = await response.json()
        toast.error(error.message || 'Erreur lors de la création')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de la création')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Wrapper>
      <div className="flex items-center gap-4 mb-6">
        <Link href="/boutiques" className="btn btn-ghost btn-sm">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex items-center gap-3">
          <Building2 className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold">Nouvelle Boutique</h1>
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
              <span className="label-text">Numéro WhatsApp *</span>
            </label>
            <input
              type="tel"
              name="boutiquePhone"
              placeholder="+241 XX XX XX XX"
              className="input input-bordered w-full"
              value={formData.boutiquePhone}
              onChange={handleChange}
              required
            />
            <label className="label">
              <span className="label-text-alt">Ce numéro sera utilisé pour recevoir les commandes WhatsApp</span>
            </label>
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

          <div className="flex gap-4">
            <button
              type="submit"
              className={`btn btn-primary ${loading ? 'loading' : ''}`}
              disabled={loading}
            >
              {loading ? 'Création...' : 'Créer la boutique'}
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

export default NewBoutiquePage
