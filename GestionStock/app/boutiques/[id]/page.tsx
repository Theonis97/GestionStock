"use client"
import React, { useEffect, useState, use } from 'react'
import Wrapper from '../../components/Wrapper'
import { useAuth } from '../../contexts/AuthContext';
import { Building2, ArrowLeft, Package, Users, MapPin, Phone, Mail, Calendar, Filter } from 'lucide-react';
import Link from 'next/link'
import { toast } from 'react-toastify';
import ProductImage from '../../components/ProductImage'
import EmptyState from '../../components/EmptyState'

interface Boutique {
  id: string
  name: string
  email: string
  address?: string
  phone?: string
  description?: string
  isActive: boolean
  createdAt: string
}

interface Delivery {
  id: string
  status: string
  deliveryDate?: string
  notes?: string
  createdAt: string
  deliveryPerson: {
    firstName: string
    lastName: string
  }
  items: {
    quantity: number
    warehouseProduct: {
      name: string
      unit: string
    }
  }[]
}

interface StockAssignment {
  id: string
  quantity: number
  status: string
  notes?: string
  createdAt: string
  warehouseProduct: {
    id: string
    name: string
    imageUrl: string
    unit: string
    currentStock: number
    category: {
      name: string
    }
  }
  assignedBy: {
    firstName: string
    lastName: string
    email: string
  }
}

interface StockItem {
  id: string
  quantity: number
  warehouseProduct: {
    id: string
    name: string
    imageUrl: string
    unit: string
    category: {
      name: string
    }
  }
}

interface BoutiqueDetailPageProps {
  params: Promise<{
    id: string
  }>
}

// Interface pour le badge de statut
interface StatusBadge {
  className: string
  text: string
}

// Fonction pour obtenir les styles des badges de statut
const getStatusBadge = (status: string): StatusBadge => {
  switch (status) {
    case 'APPROVED':
      return { className: 'badge-success', text: 'Approuvé' }
    case 'PENDING':
      return { className: 'badge-warning', text: 'En attente' }
    case 'REJECTED':
      return { className: 'badge-error', text: 'Rejeté' }
    default:
      return { className: 'badge-neutral', text: status }
  }
}

const BoutiqueDetailPage = ({ params }: BoutiqueDetailPageProps) => {
  const { user } = useAuth()
  const resolvedParams = use(params)
  const [boutique, setBoutique] = useState<Boutique | null>(null)
  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [assignments, setAssignments] = useState<StockAssignment[]>([])
  const [stockItems, setStockItems] = useState<StockItem[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPeriod, setSelectedPeriod] = useState<'all' | 'day' | 'week' | 'month' | 'year'>('all')
  const [filteredAssignments, setFilteredAssignments] = useState<StockAssignment[]>([])

  const fetchBoutiqueDetails = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      const headers = {
        ...(token && { 'Authorization': `Bearer ${token}` }),
      }

      const [boutiqueResponse, deliveriesResponse, assignmentsResponse, stockResponse] = await Promise.all([
        fetch(`/api/boutiques/${resolvedParams.id}`, { headers }),
        fetch(`/api/boutiques/${resolvedParams.id}/deliveries`, { headers }),
        fetch(`/api/boutiques/${resolvedParams.id}/assignments`, { headers }),
        fetch(`/api/boutiques/${resolvedParams.id}/stock`, { headers })
      ])

      if (boutiqueResponse.ok) {
        const boutiqueData = await boutiqueResponse.json()
        setBoutique(boutiqueData)
      } else {
        const errorData = await boutiqueResponse.json()
        toast.error(`Erreur: ${errorData.error || 'Boutique non trouvée'}`)
      }

      if (deliveriesResponse.ok) {
        const deliveriesData = await deliveriesResponse.json()
        setDeliveries(deliveriesData)
      } else {
        setDeliveries([])
      }

      if (assignmentsResponse.ok) {
        const assignmentsData = await assignmentsResponse.json()
        setAssignments(assignmentsData)
      } else {
        setAssignments([])
      }

      if (stockResponse.ok) {
        const stockData = await stockResponse.json()
        setStockItems(stockData)
      } else {
        setStockItems([])
      }
    } catch (error) {
      console.error('Erreur lors du chargement:', error)
      toast.error('Erreur lors du chargement des données')
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const statusMap = {
      PENDING: { class: 'badge-warning', text: 'En attente' },
      APPROVED: { class: 'badge-info', text: 'Approuvé' },
      DELIVERED: { class: 'badge-success', text: 'Livré' },
      CANCELLED: { class: 'badge-error', text: 'Annulé' }
    }
    const statusInfo = statusMap[status as keyof typeof statusMap] || { class: 'badge-neutral', text: status }
    return <span className={`badge ${statusInfo.class}`}>{statusInfo.text}</span>
  }

  // Fonction pour filtrer les affectations par période
  const filterAssignmentsByPeriod = (assignments: StockAssignment[], period: string) => {
    if (period === 'all') return assignments

    const now = new Date()
    const filterDate = new Date()

    switch (period) {
      case 'day':
        filterDate.setDate(now.getDate() - 1)
        break
      case 'week':
        filterDate.setDate(now.getDate() - 7)
        break
      case 'month':
        filterDate.setMonth(now.getMonth() - 1)
        break
      case 'year':
        filterDate.setFullYear(now.getFullYear() - 1)
        break
      default:
        return assignments
    }

    return assignments.filter(assignment => {
      const assignmentDate = new Date(assignment.createdAt)
      return assignmentDate >= filterDate
    })
  }

  // Mettre à jour les affectations filtrées quand la période ou les affectations changent
  useEffect(() => {
    const filtered = filterAssignmentsByPeriod(assignments, selectedPeriod)
    setFilteredAssignments(filtered)
  }, [assignments, selectedPeriod])

  useEffect(() => {
    fetchBoutiqueDetails()
  }, [resolvedParams.id])

  if (loading) {
    return (
      <Wrapper>
        <div className="flex justify-center items-center h-64">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      </Wrapper>
    )
  }

  if (!boutique) {
    return (
      <Wrapper>
        <EmptyState
          title="Boutique non trouvée"
          message="La boutique que vous recherchez n'existe pas ou a été supprimée"
          icon={Building2}
        />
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
          <h1 className="text-3xl font-bold">{boutique.name}</h1>
        </div>
      </div>

      {/* Informations de la boutique */}
      <div className="card bg-base-100 shadow-xl mb-6">
        <div className="card-body">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-primary" />
                <span className="font-medium">Email:</span>
                <span>{boutique.email}</span>
              </div>
              
              {boutique.address && (
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-primary" />
                  <span className="font-medium">Adresse:</span>
                  <span>{boutique.address}</span>
                </div>
              )}
              
              {boutique.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-primary" />
                  <span className="font-medium">Téléphone:</span>
                  <span>{boutique.phone}</span>
                </div>
              )}
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="font-medium">Statut:</span>
                <span className={`badge ${boutique.isActive ? 'badge-success' : 'badge-error'}`}>
                  {boutique.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              
              <div className="flex items-center gap-3">
                <span className="font-medium">Créée le:</span>
                <span>{new Date(boutique.createdAt).toLocaleDateString('fr-FR')}</span>
              </div>
            </div>
          </div>
          
          {boutique.description && (
            <div className="mt-4">
              <span className="font-medium">Description:</span>
              <p className="mt-2 text-base-content/70">{boutique.description}</p>
            </div>
          )}
        </div>
      </div>

      {/* Statistiques */}
      <div className="stats shadow mb-6">
        <div className="stat">
          <div className="stat-figure text-primary">
            <Package className="w-8 h-8" />
          </div>
          <div className="stat-title">Total des affectations</div>
          <div className="stat-value text-primary">{assignments.length}</div>
        </div>
        
        <div className="stat">
          <div className="stat-figure text-secondary">
            <Users className="w-8 h-8" />
          </div>
          <div className="stat-title">Gestionnaires uniques</div>
          <div className="stat-value text-secondary">
            {new Set(assignments.map(a => a.assignedBy.firstName + a.assignedBy.lastName)).size}
          </div>
        </div>

        <div className="stat">
          <div className="stat-figure text-accent">
            <Calendar className="w-8 h-8" />
          </div>
          <div className="stat-title">Affectations cette période</div>
          <div className="stat-value text-accent">{filteredAssignments.length}</div>
        </div>

        <div className="stat">
          <div className="stat-figure text-success">
            <Package className="w-8 h-8" />
          </div>
          <div className="stat-title">Stock actuel</div>
          <div className="stat-value text-success">{stockItems.length} produits</div>
        </div>
      </div>

      {/* Stock actuel de la boutique */}
      <div className="card bg-base-100 shadow-xl mb-6">
        <div className="card-body">
          <h2 className="card-title mb-4">📦 Stock Actuel de la Boutique</h2>
          
          {stockItems.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Aucun stock"
              message="Cette boutique n'a actuellement aucun stock"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Produit</th>
                    <th>Stock actuel</th>
                    <th>Unité</th>
                    <th>Catégorie</th>
                  </tr>
                </thead>
                <tbody>
                  {stockItems.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <ProductImage
                            src={item.warehouseProduct.imageUrl}
                            alt={item.warehouseProduct.name}
                            heightClass="h-12"
                            widthClass="w-12"
                          />
                          <div>
                            <div className="font-bold">{item.warehouseProduct.name}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="font-semibold text-green-600 text-lg">
                          {item.quantity}
                        </span>
                      </td>
                      <td>
                        <span className="text-sm text-gray-600">
                          {item.warehouseProduct.unit}
                        </span>
                      </td>
                      <td>
                        <span className="badge badge-outline">
                          {item.warehouseProduct.category?.name || 'Sans catégorie'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Affectations de stock */}
      <div className="card bg-base-100 shadow-xl mb-6">
        <div className="card-body">
          <h2 className="card-title mb-4">📦 Stock Affecté</h2>
          
          {assignments.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Aucun stock affecté"
              message="Cette boutique n'a encore reçu aucun stock du grand dépôt"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Produit</th>
                    <th>Stock de départ</th>
                    <th>Stock affecté</th>
                    <th>Date d'affectation</th>
                    <th>Affecté par</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {assignments.map((assignment) => (
                    <tr key={assignment.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <ProductImage
                            src={assignment.warehouseProduct.imageUrl}
                            alt={assignment.warehouseProduct.name}
                            heightClass="h-12"
                            widthClass="w-12"
                          />
                          <div>
                            <div className="font-bold">{assignment.warehouseProduct.name}</div>
                            <div className="text-sm opacity-50">{assignment.warehouseProduct.category?.name || 'Sans catégorie'}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="font-semibold text-blue-600">
                          {assignment.warehouseProduct.currentStock} {assignment.warehouseProduct.unit}
                        </span>
                      </td>
                      <td>
                        <span className="font-semibold text-green-600">
                          {assignment.quantity} {assignment.warehouseProduct.unit}
                        </span>
                      </td>
                      <td>
                        <span className="text-sm">
                          {new Date(assignment.createdAt).toLocaleDateString('fr-FR', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </td>
                      <td>
                        <div className="text-sm">
                          <div className="font-medium">{assignment.assignedBy.firstName} {assignment.assignedBy.lastName}</div>
                          <div className="text-gray-500">{assignment.assignedBy.email}</div>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${
                          assignment.status === 'APPROVED' ? 'badge-success' :
                          assignment.status === 'PENDING' ? 'badge-warning' :
                          assignment.status === 'REJECTED' ? 'badge-error' :
                          'badge-neutral'
                        }`}>
                          {assignment.status === 'APPROVED' ? 'Approuvé' :
                           assignment.status === 'PENDING' ? 'En attente' :
                           assignment.status === 'REJECTED' ? 'Rejeté' :
                           assignment.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Historique des affectations avec filtrage */}
      <div className="card bg-base-100 shadow-xl">
        <div className="card-body">
          <div className="flex justify-between items-center mb-4">
            <h2 className="card-title">📊 Historique des Affectations</h2>
            
            {/* Filtres de période */}
            <div className="flex gap-2">
              <div className="dropdown dropdown-end">
                <div tabIndex={0} role="button" className="btn btn-outline btn-sm">
                  <Filter className="w-4 h-4" />
                  Période
                </div>
                <ul tabIndex={0} className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-52">
                  <li>
                    <button 
                      className={selectedPeriod === 'all' ? 'active' : ''}
                      onClick={() => setSelectedPeriod('all')}
                    >
                      Toutes les périodes
                    </button>
                  </li>
                  <li>
                    <button 
                      className={selectedPeriod === 'day' ? 'active' : ''}
                      onClick={() => setSelectedPeriod('day')}
                    >
                      Aujourd'hui
                    </button>
                  </li>
                  <li>
                    <button 
                      className={selectedPeriod === 'week' ? 'active' : ''}
                      onClick={() => setSelectedPeriod('week')}
                    >
                      Cette semaine
                    </button>
                  </li>
                  <li>
                    <button 
                      className={selectedPeriod === 'month' ? 'active' : ''}
                      onClick={() => setSelectedPeriod('month')}
                    >
                      Ce mois
                    </button>
                  </li>
                  <li>
                    <button 
                      className={selectedPeriod === 'year' ? 'active' : ''}
                      onClick={() => setSelectedPeriod('year')}
                    >
                      Cette année
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Indicateur de période sélectionnée */}
          <div className="mb-4">
            <span className="badge badge-info">
              {selectedPeriod === 'all' && 'Toutes les affectations'}
              {selectedPeriod === 'day' && 'Affectations d\'aujourd\'hui'}
              {selectedPeriod === 'week' && 'Affectations de cette semaine'}
              {selectedPeriod === 'month' && 'Affectations de ce mois'}
              {selectedPeriod === 'year' && 'Affectations de cette année'}
            </span>
            <span className="ml-2 text-sm text-base-content/70">
              ({filteredAssignments.length} affectation{filteredAssignments.length > 1 ? 's' : ''})
            </span>
          </div>
          
          {filteredAssignments.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Aucune affectation"
              message={
                selectedPeriod === 'all' 
                  ? "Cette boutique n'a encore reçu aucune affectation de stock"
                  : `Aucune affectation trouvée pour la période sélectionnée`
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Produit</th>
                    <th>Quantité affectée</th>
                    <th>Gestionnaire</th>
                    <th>Statut</th>
                    <th>Date d'affectation</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssignments.map((assignment) => (
                    <tr key={assignment.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <ProductImage
                            src={assignment.warehouseProduct.imageUrl}
                            alt={assignment.warehouseProduct.name}
                            heightClass="h-12"
                            widthClass="w-12"
                          />
                          <div>
                            <div className="font-medium">{assignment.warehouseProduct.name}</div>
                            <div className="text-sm text-base-content/70">
                              {assignment.warehouseProduct.category?.name || 'Sans catégorie'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="font-medium text-green-600">
                        {assignment.quantity} {assignment.warehouseProduct.unit}
                      </td>
                      <td>
                        <div className="text-sm">
                          <div className="font-medium">
                            {assignment.assignedBy.firstName} {assignment.assignedBy.lastName}
                          </div>
                          <div className="text-gray-500">{assignment.assignedBy.email}</div>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${
                          assignment.status === 'APPROVED' ? 'badge-success' :
                          assignment.status === 'PENDING' ? 'badge-warning' :
                          assignment.status === 'REJECTED' ? 'badge-error' :
                          'badge-neutral'
                        }`}>
                          {assignment.status === 'APPROVED' ? 'Approuvé' :
                           assignment.status === 'PENDING' ? 'En attente' :
                           assignment.status === 'REJECTED' ? 'Rejeté' :
                           assignment.status}
                        </span>
                      </td>
                      <td>
                        <span className="text-sm">
                          {new Date(assignment.createdAt).toLocaleDateString('fr-FR', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </td>
                      <td>{assignment.notes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Wrapper>
  )
}

export default BoutiqueDetailPage
