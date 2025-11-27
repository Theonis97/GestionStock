"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../../components/Wrapper'
import { useAuth } from '../../contexts/AuthContext';
import { TrendingUp, Plus, Clock, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { toast } from 'react-toastify';
import ProductImage from '../../components/ProductImage'

interface ReplenishmentRequest {
  _id?: string
  id?: string
  quantity: number
  reason: string
  status: string
  notes?: string
  createdAt: string
  processedAt?: string
  processedBy?: {
    firstName: string
    lastName: string
  }
  warehouseProduct: {
    _id?: string
    id?: string
    name: string
    imageUrl: string
    unit: string
  }
}

interface WarehouseProduct {
  _id?: string
  id?: string
  name: string
  imageUrl: string
  unit: string
  category: {
    name: string
  }
}

const ReplenishmentRequestsPage = () => {
  const { user } = useAuth()
  const [requests, setRequests] = useState<ReplenishmentRequest[]>([])
  const [products, setProducts] = useState<WarehouseProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    warehouseProductId: '',
    quantity: 1,
    reason: '',
    notes: ''
  })

  const fetchData = async () => {
    try {
      if (!user?._id) return
      
      const [requestsRes, productsRes] = await Promise.all([
        fetch(`/api/delivery-persons/${user._id}/replenishment-requests`),
        fetch('/api/warehouse/products')
      ])

      if (requestsRes.ok) {
        const requestsData = await requestsRes.json()
        setRequests(requestsData)
      }

      if (productsRes.ok) {
        const productsData = await productsRes.json()
        setProducts(productsData)
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors du chargement des données')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user?._id) {
      fetchData()
    }
  }, [user?._id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.warehouseProductId || !formData.quantity || !formData.reason) {
      toast.error('Veuillez remplir tous les champs obligatoires')
      return
    }

    try {
      if (!user?._id) {
        toast.error('Utilisateur non connecté')
        return
      }
      
      const response = await fetch(`/api/delivery-persons/${user._id}/replenishment-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      })

      if (response.ok) {
        toast.success('Demande de réapprovisionnement créée avec succès !')
        setShowForm(false)
        setFormData({
          warehouseProductId: '',
          quantity: 1,
          reason: '',
          notes: ''
        })
        fetchData()
      } else {
        const error = await response.json()
        toast.error(error.message || 'Erreur lors de la création de la demande')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de la création de la demande')
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return { className: 'badge-warning', text: 'En attente', icon: Clock }
      case 'APPROVED':
        return { className: 'badge-success', text: 'Approuvée', icon: CheckCircle }
      case 'REJECTED':
        return { className: 'badge-error', text: 'Rejetée', icon: XCircle }
      case 'PROCESSED':
        return { className: 'badge-info', text: 'Traitée', icon: CheckCircle }
      default:
        return { className: 'badge-neutral', text: status, icon: Clock }
    }
  }

  if (loading) {
    return (
      <Wrapper>
        <div className="flex items-center justify-center h-64">
          <div className="loading loading-spinner loading-lg"></div>
        </div>
      </Wrapper>
    )
  }

  const resolveProductId = (product: WarehouseProduct, index: number) => {
    return product.id || product._id || `product-${index}`
  }

  return (
    <Wrapper>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <TrendingUp className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold">Demandes de Réapprovisionnement</h1>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={fetchData}
              className="btn btn-ghost"
            >
              <RefreshCw className="w-4 h-4" />
              Actualiser
            </button>
            <button 
              onClick={() => setShowForm(true)}
              className="btn btn-primary"
            >
              <Plus className="w-4 h-4" />
              Nouvelle Demande
            </button>
          </div>
        </div>

        {/* Requests List */}
        {requests.length === 0 ? (
          <div className="card bg-base-100 shadow">
            <div className="card-body text-center">
              <TrendingUp className="w-16 h-16 text-base-content/30 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Aucune demande</h3>
              <p className="text-base-content/70 mb-4">
                Vous n'avez pas encore fait de demande de réapprovisionnement.
              </p>
              <button 
                onClick={() => setShowForm(true)}
                className="btn btn-primary"
              >
                <Plus className="w-4 h-4" />
                Créer une demande
              </button>
            </div>
          </div>
        ) : (
          <div className="card bg-base-100 shadow">
            <div className="card-body">
              <h2 className="card-title mb-4">Mes Demandes</h2>
              <div className="overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Produit</th>
                      <th>Quantité</th>
                      <th>Raison</th>
                      <th>Statut</th>
                      <th>Date</th>
                      <th>Traité par</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map((request, index) => {
                      const statusBadge = getStatusBadge(request.status)
                      const StatusIcon = statusBadge.icon
                      return (
                        <tr key={request._id || request.id || `request-${index}`}>
                          <td>
                            <div className="flex items-center gap-3">
                              <ProductImage 
                                src={request.warehouseProduct.imageUrl}
                                alt={request.warehouseProduct.name}
                                heightClass="h-10"
                                widthClass="w-10"
                              />
                              <div>
                                <div className="font-semibold">{request.warehouseProduct.name}</div>
                                <div className="text-sm text-base-content/70">
                                  {request.warehouseProduct.unit}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="font-semibold">{request.quantity}</span>
                          </td>
                          <td>
                            <span className="text-sm">{request.reason}</span>
                          </td>
                          <td>
                            <span className={`badge ${statusBadge.className} flex items-center gap-1`}>
                              <StatusIcon className="w-3 h-3" />
                              {statusBadge.text}
                            </span>
                          </td>
                          <td>
                            <div className="text-sm">
                              <div>{new Date(request.createdAt).toLocaleDateString('fr-FR')}</div>
                              <div className="text-base-content/70">
                                {new Date(request.createdAt).toLocaleTimeString('fr-FR')}
                              </div>
                            </div>
                          </td>
                          <td>
                            {request.processedBy ? (
                              <span className="text-sm">
                                {request.processedBy.firstName} {request.processedBy.lastName}
                              </span>
                            ) : (
                              <span className="text-base-content/50">-</span>
                            )}
                          </td>
                          <td>
                            {request.notes ? (
                              <span className="text-sm">{request.notes}</span>
                            ) : (
                              <span className="text-base-content/50">-</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* New Request Modal */}
        {showForm && (
          <div className="modal modal-open">
            <div className="modal-box">
              <h3 className="font-bold text-lg mb-4">Nouvelle Demande de Réapprovisionnement</h3>
              
              <form onSubmit={handleSubmit} className="space-y-4">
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
                    {products.map((product, index) => {
                      const productId = resolveProductId(product, index)
                      return (
                        <option key={productId} value={productId}>
                          {product.name} ({product.unit})
                        </option>
                      )
                    })}
                  </select>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Quantité demandée *</span>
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
                    <span className="label-text">Raison de la demande *</span>
                  </label>
                  <select 
                    className="select select-bordered"
                    value={formData.reason}
                    onChange={(e) => setFormData({...formData, reason: e.target.value})}
                    required
                  >
                    <option value="">Sélectionner une raison</option>
                    <option value="Stock faible">Stock faible</option>
                    <option value="Commande importante">Commande importante</option>
                    <option value="Produit populaire">Produit populaire</option>
                    <option value="Préparation événement">Préparation événement</option>
                    <option value="Autre">Autre</option>
                  </select>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Notes supplémentaires</span>
                  </label>
                  <textarea 
                    className="textarea textarea-bordered"
                    placeholder="Ajoutez des détails sur votre demande..."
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
                    Créer la demande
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

export default ReplenishmentRequestsPage
