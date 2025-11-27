"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../../components/Wrapper'
import { Package, CheckCircle, XCircle, Clock, Truck, Plus } from 'lucide-react';
import { toast } from 'react-toastify';
import EmptyState from '../../components/EmptyState'

interface Assignment {
  _id: string
  quantity: number
  status: string
  notes: string
  createdAt: string
  warehouseProduct: {
    _id: string
    name: string
    unit: string
    imageUrl: string
    category: {
      name: string
    }
  }
  boutique: {
    _id: string
    name: string
    address: string
  }
  assignedBy: {
    firstName: string
    lastName: string
    email: string
  }
}

interface Boutique {
  _id: string
  name: string
  address: string
}

interface WarehouseProduct {
  _id: string
  name: string
  unit: string
  imageUrl: string
  currentStock: number
  category: {
    name: string
  }
}

const AssignmentsPage = () => {
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [boutiques, setBoutiques] = useState<Boutique[]>([])
  const [products, setProducts] = useState<WarehouseProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('ALL')
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    warehouseProductId: '',
    quantity: 1,
    boutiqueId: '',
    notes: ''
  })

  const fetchData = async () => {
    try {
      console.log('🔄 Chargement des données...')
      const [assignmentsRes, boutiquesRes, productsRes] = await Promise.all([
        fetch(filter === 'ALL' ? '/api/warehouse/assignments' : `/api/warehouse/assignments?status=${filter}`),
        fetch('/api/boutiques'),
        fetch('/api/warehouse/products')
      ])

      console.log('📦 Réponse produits:', productsRes.status, productsRes.statusText)
      console.log('🏪 Réponse boutiques:', boutiquesRes.status, boutiquesRes.statusText)
      console.log('📋 Réponse affectations:', assignmentsRes.status, assignmentsRes.statusText)

      if (assignmentsRes.ok) {
        const assignmentsData = await assignmentsRes.json()
        console.log('✅ Affectations chargées:', assignmentsData.length)
        setAssignments(assignmentsData)
      } else {
        console.error('❌ Erreur affectations:', await assignmentsRes.text())
      }

      if (boutiquesRes.ok) {
        const boutiquesData = await boutiquesRes.json()
        console.log('✅ Boutiques chargées:', boutiquesData.length)
        setBoutiques(boutiquesData)
      } else {
        console.error('❌ Erreur boutiques:', await boutiquesRes.text())
      }

      if (productsRes.ok) {
        const productsData = await productsRes.json()
        console.log('✅ Produits chargés:', productsData.length, productsData)
        setProducts(productsData)
      } else {
        const errorText = await productsRes.text()
        console.error('❌ Erreur produits:', errorText)
        toast.error('Impossible de charger les produits. Vérifiez que vous êtes connecté.')
      }
    } catch (error) {
      console.error('❌ Erreur générale:', error)
      toast.error('Erreur lors du chargement des données')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [filter])

  const updateAssignmentStatus = async (assignmentId: string, status: string) => {
    try {
      const response = await fetch(`/api/warehouse/assignments/${assignmentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status })
      })

      if (response.ok) {
        toast.success('Statut mis à jour avec succès')
        fetchData() // Recharger les données
      } else {
        const error = await response.json()
        toast.error(error.message || 'Erreur lors de la mise à jour')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de la mise à jour')
    }
  }

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.warehouseProductId || !formData.quantity || !formData.boutiqueId) {
      toast.error('Veuillez remplir tous les champs obligatoires')
      return
    }

    try {
      const response = await fetch('/api/warehouse/assignments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          warehouseProductId: formData.warehouseProductId,
          quantity: formData.quantity,
          boutiqueId: formData.boutiqueId,
          notes: formData.notes
        })
      })

      if (response.ok) {
        toast.success('Affectation créée avec succès !')
        setShowForm(false)
        setFormData({
          warehouseProductId: '',
          quantity: 1,
          boutiqueId: '',
          notes: ''
        })
        fetchData()
      } else {
        const error = await response.json()
        console.error('❌ Erreur API:', error)
        toast.error(error.error || error.message || 'Erreur lors de la création de l\'affectation')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de la création de l\'affectation')
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PENDING': return <Clock className="w-5 h-5" />
      case 'APPROVED': return <CheckCircle className="w-5 h-5" />
      case 'DELIVERED': return <Truck className="w-5 h-5" />
      case 'CANCELLED': return <XCircle className="w-5 h-5" />
      default: return <Clock className="w-5 h-5" />
    }
  }

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'PENDING': return 'badge-warning'
      case 'APPROVED': return 'badge-info'
      case 'DELIVERED': return 'badge-success'
      case 'CANCELLED': return 'badge-error'
      default: return 'badge-neutral'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'PENDING': return 'En attente'
      case 'APPROVED': return 'Approuvé'
      case 'DELIVERED': return 'Livré'
      case 'CANCELLED': return 'Annulé'
      default: return status
    }
  }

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
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-base-content mb-2">
              Gestion des Affectations
            </h1>
            <p className="text-base-content/70">
              Affecter des produits aux boutiques
            </p>
          </div>
          <button 
            onClick={() => setShowForm(true)}
            className="btn btn-primary"
          >
            <Plus className="w-4 h-4" />
            Nouvelle Affectation
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="stat bg-base-200 rounded-lg">
            <div className="stat-figure text-warning">
              <Clock className="w-8 h-8" />
            </div>
            <div className="stat-title">En attente</div>
            <div className="stat-value text-warning">
              {assignments.filter(a => a.status === 'PENDING').length}
            </div>
          </div>
          
          <div className="stat bg-base-200 rounded-lg">
            <div className="stat-figure text-info">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div className="stat-title">Approuvées</div>
            <div className="stat-value text-info">
              {assignments.filter(a => a.status === 'APPROVED').length}
            </div>
          </div>
          
          <div className="stat bg-base-200 rounded-lg">
            <div className="stat-figure text-success">
              <Truck className="w-8 h-8" />
            </div>
            <div className="stat-title">Livrées</div>
            <div className="stat-value text-success">
              {assignments.filter(a => a.status === 'DELIVERED').length}
            </div>
          </div>
          
          <div className="stat bg-base-200 rounded-lg">
            <div className="stat-figure text-error">
              <XCircle className="w-8 h-8" />
            </div>
            <div className="stat-title">Annulées</div>
            <div className="stat-value text-error">
              {assignments.filter(a => a.status === 'CANCELLED').length}
            </div>
          </div>
        </div>

        {/* Filter */}
        <div className="bg-base-200 rounded-lg p-6 mb-8">
          <div className="flex gap-4">
            <button
              className={`btn ${filter === 'ALL' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFilter('ALL')}
            >
              Toutes
            </button>
            <button
              className={`btn ${filter === 'PENDING' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFilter('PENDING')}
            >
              En attente
            </button>
            <button
              className={`btn ${filter === 'APPROVED' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFilter('APPROVED')}
            >
              Approuvées
            </button>
            <button
              className={`btn ${filter === 'DELIVERED' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFilter('DELIVERED')}
            >
              Livrées
            </button>
            <button
              className={`btn ${filter === 'CANCELLED' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFilter('CANCELLED')}
            >
              Annulées
            </button>
          </div>
        </div>

        {/* Assignments List */}
        {assignments.length === 0 ? (
          <EmptyState
            icon={Package}
            title="Aucune affectation trouvée"
            message={filter === 'ALL' ? "Aucune affectation n'a été créée" : `Aucune affectation avec le statut "${getStatusText(filter)}"`}
          />
        ) : (
          <div className="space-y-6">
            {assignments.map(assignment => {
              // Vérifier si warehouseProduct existe
              if (!assignment.warehouseProduct) {
                return null;
              }
              
              return (
              <div key={assignment._id} className="card bg-base-100 shadow-xl">
                <div className="card-body">
                  <div className="flex items-start gap-6">
                    <img
                      src={assignment.warehouseProduct.imageUrl || '/placeholder-product.svg'}
                      alt={assignment.warehouseProduct.name}
                      className="w-20 h-20 object-cover rounded-lg"
                    />
                    
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h2 className="card-title text-lg">{assignment.warehouseProduct.name}</h2>
                          <p className="text-base-content/70 text-sm">
                            {assignment.warehouseProduct.category?.name || 'Sans catégorie'}
                          </p>
                        </div>
                        <span className={`badge ${getStatusClass(assignment.status)}`}>
                          {getStatusIcon(assignment.status)}
                          {getStatusText(assignment.status)}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <div>
                          <span className="text-sm text-base-content/70">Boutique:</span>
                          <div className="font-semibold">{assignment.boutique.name}</div>
                          <div className="text-sm text-base-content/70">{assignment.boutique.address}</div>
                        </div>
                        
                        <div>
                          <span className="text-sm text-base-content/70">Quantité:</span>
                          <div className="font-semibold">
                            {assignment.quantity} {assignment.warehouseProduct.unit}
                          </div>
                        </div>
                        
                        <div>
                          <span className="text-sm text-base-content/70">Affecté par:</span>
                          <div className="font-semibold">
                            {assignment.assignedBy.firstName} {assignment.assignedBy.lastName}
                          </div>
                          <div className="text-sm text-base-content/70">{assignment.assignedBy.email}</div>
                        </div>
                      </div>
                      
                      {assignment.notes && (
                        <div className="mb-4">
                          <span className="text-sm text-base-content/70">Notes:</span>
                          <p className="text-sm bg-base-200 p-2 rounded">{assignment.notes}</p>
                        </div>
                      )}
                      
                      <div className="text-sm text-base-content/70">
                        Créé le {new Date(assignment.createdAt).toLocaleDateString('fr-FR', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </div>
                  </div>
                  
                  {/* Actions */}
                  {assignment.status === 'PENDING' && (
                    <div className="card-actions justify-end mt-4">
                      <button
                        className="btn btn-error btn-sm"
                        onClick={() => updateAssignmentStatus(assignment._id, 'CANCELLED')}
                      >
                        <XCircle className="w-4 h-4" />
                        Annuler
                      </button>
                      <button
                        className="btn btn-success btn-sm"
                        onClick={() => updateAssignmentStatus(assignment._id, 'APPROVED')}
                      >
                        <CheckCircle className="w-4 h-4" />
                        Approuver
                      </button>
                    </div>
                  )}
                  
                </div>
              </div>
              );
            })}
          </div>
        )}

        {/* New Assignment Modal */}
        {showForm && (
          <div className="modal modal-open">
            <div className="modal-box">
              <h3 className="font-bold text-lg mb-4">Nouvelle Affectation</h3>
              
              <form onSubmit={handleCreateAssignment} className="space-y-4">

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Produit *</span>
                  </label>
                  <select 
                    className="select select-bordered"
                    value={formData.warehouseProductId}
                    onChange={(e) => setFormData({...formData, warehouseProductId: e.target.value})}
                    required
                  >
                    <option value="">Sélectionner un produit</option>
                    {products.map((product) => (
                      <option key={product._id} value={product._id}>
                        {product.name} - Stock: {product.currentStock} {product.unit}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Boutique *</span>
                  </label>
                  <select 
                    className="select select-bordered"
                    value={formData.boutiqueId}
                    onChange={(e) => setFormData({...formData, boutiqueId: e.target.value})}
                    required
                  >
                    <option value="">Sélectionner une boutique</option>
                    {boutiques.map((boutique) => (
                      <option key={boutique._id} value={boutique._id}>
                        {boutique.name} - {boutique.address}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Quantité *</span>
                  </label>
                  <input 
                    type="number" 
                    className="input input-bordered"
                    min="1"
                    value={formData.quantity}
                    onChange={(e) => setFormData({...formData, quantity: parseInt(e.target.value)})}
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Notes</span>
                  </label>
                  <textarea 
                    className="textarea textarea-bordered"
                    placeholder="Ajoutez des notes sur cette affectation..."
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  />
                </div>

                <div className="modal-action">
                  <button 
                    type="button" 
                    className="btn btn-ghost"
                    onClick={() => setShowForm(false)}
                  >
                    Annuler
                  </button>
                  <button 
                    type="submit" 
                    className="btn btn-primary"
                  >
                    Créer l'affectation
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Wrapper>
  )
}

export default AssignmentsPage
