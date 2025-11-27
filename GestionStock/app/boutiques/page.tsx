"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../components/Wrapper'
import { useAuth } from '../contexts/AuthContext';
import { Building2, Plus, Eye, Edit, Trash2, RefreshCw } from 'lucide-react';
import Link from 'next/link'
import { toast } from 'react-toastify';
import EmptyState from '../components/EmptyState'

interface Boutique {
  _id: string
  name: string
  email: string
  address?: string
  phone?: string
  description?: string
  isActive: boolean
  createdAt: string
  stockItemsCount?: number
  assignmentsCount?: number
  usersCount?: number
}

const BoutiquesPage = () => {
  const { user } = useAuth()
  const [boutiques, setBoutiques] = useState<Boutique[]>([])
  const [loading, setLoading] = useState(true)

  // Debug: Afficher l'état de l'utilisateur
  console.log('🔍 Debug - Utilisateur connecté:', user ? 'OUI' : 'NON')
  console.log('🔍 Debug - Détails utilisateur:', user)

  const fetchBoutiques = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      console.log('🔍 Debug - Token récupéré:', token ? 'PRÉSENT' : 'ABSENT')
      console.log('🔍 Debug - Token complet:', token)
      
      const response = await fetch('/api/boutiques', {
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
      })
      
      console.log('🔍 Debug - Statut réponse:', response.status)
      
      if (response.ok) {
        const data = await response.json()
        setBoutiques(data)
      } else {
        const errorData = await response.json()
        console.error('Erreur API:', errorData)
        toast.error(errorData.error || 'Erreur lors du chargement des boutiques')
      }
    } catch (error) {
      console.error('Erreur lors du chargement des boutiques:', error)
      toast.error('Erreur lors du chargement des boutiques')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteBoutique = async (boutiqueId: string) => {
    const confirmDelete = confirm("Voulez-vous vraiment supprimer cette boutique ?")
    if (!confirmDelete) return

    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`/api/boutiques/${boutiqueId}`, {
        method: 'DELETE',
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
      })

      if (response.ok) {
        toast.success('Boutique supprimée avec succès')
        fetchBoutiques()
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
  }, [])

  // Rafraîchir la liste quand la page devient visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchBoutiques()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  if (loading) {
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
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <Building2 className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold">Gestion des Boutiques</h1>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={fetchBoutiques}
            className="btn btn-ghost"
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
          <Link href="/boutiques/new" className="btn btn-primary">
            <Plus className="w-4 h-4" />
            Nouvelle Boutique
          </Link>
        </div>
      </div>

      {boutiques.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Aucune boutique disponible"
          message="Commencez par créer votre première boutique"
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th>Nom</th>
                <th>Email</th>
                <th>Téléphone</th>
                <th>Adresse</th>
                <th>Stock</th>
                <th>Affectations</th>
                <th>Utilisateurs</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {boutiques.map((boutique) => (
                <tr key={boutique._id}>
                  <td>
                    <div className="font-semibold">{boutique.name}</div>
                    {boutique.description && (
                      <div className="text-sm text-base-content/70">{boutique.description}</div>
                    )}
                  </td>
                  <td>{boutique.email}</td>
                  <td>{boutique.phone || '-'}</td>
                  <td>{boutique.address || '-'}</td>
                  <td>
                    <span className="badge badge-outline">{boutique.stockItemsCount || 0}</span>
                  </td>
                  <td>
                    <span className="badge badge-outline">{boutique.assignmentsCount || 0}</span>
                  </td>
                  <td>
                    <span className="badge badge-outline">{boutique.usersCount || 0}</span>
                  </td>
                  <td>
                    <div className={`badge ${boutique.isActive ? 'badge-success' : 'badge-error'}`}>
                      {boutique.isActive ? 'Active' : 'Inactive'}
                    </div>
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <Link 
                        href={`/boutiques/${boutique._id}`} 
                        className="btn btn-xs btn-outline"
                      >
                        <Eye className="w-3 h-3" />
                      </Link>
                      <Link 
                        href={`/boutiques/${boutique._id}/edit`} 
                        className="btn btn-xs btn-primary"
                      >
                        <Edit className="w-3 h-3" />
                      </Link>
                      <button 
                        onClick={() => handleDeleteBoutique(boutique._id)}
                        className="btn btn-xs btn-error"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Wrapper>
  )
}

export default BoutiquesPage
