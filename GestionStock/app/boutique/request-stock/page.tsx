"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../../components/Wrapper'
import { useAuth } from '../../contexts/AuthContext';
import { AlertTriangle, TrendingUp, Package, ArrowLeft, Send, Clock } from 'lucide-react';
import Link from 'next/link'
import { toast } from 'react-toastify';
import ProductImage from '../../components/ProductImage'

interface BoutiqueProduct {
  id: string
  quantity: number
  warehouseProduct: {
    id: string
    name: string
    description: string
    unit: string
    imageUrl: string
    category: {
      name: string
    }
  }
}

interface ReplenishmentRequest {
  id: string
  quantity: number
  priority: string
  reason: string
  status: string
  createdAt: string
  warehouseProduct: {
    name: string
    unit: string
    imageUrl: string
  }
}

const RequestStockPage = () => {
  const { user } = useAuth()
  const [products, setProducts] = useState<BoutiqueProduct[]>([])
  const [requests, setRequests] = useState<ReplenishmentRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [showRequestModal, setShowRequestModal] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<BoutiqueProduct | null>(null)
  const [requestQuantity, setRequestQuantity] = useState(1)
  const [requestReason, setRequestReason] = useState('')
  const [requestPriority, setRequestPriority] = useState('MEDIUM')

  const fetchData = async () => {
    try {
      if (!user?.boutiqueId) return

      const token = localStorage.getItem('auth_token')
      const headers = {
        ...(token && { 'Authorization': `Bearer ${token}` }),
      }

      const [productsRes, requestsRes] = await Promise.all([
        fetch(`/api/boutiques/${user.boutiqueId}/stock`, { headers }),
        fetch(`/api/boutique/replenishment-requests?boutiqueId=${user.boutiqueId}`, { headers })
      ])

      if (productsRes.ok) {
        const productsData = await productsRes.json()
        setProducts(productsData)
      }

      if (requestsRes.ok) {
        const requestsData = await requestsRes.json()
        setRequests(requestsData.requests || [])
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors du chargement des données')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [user])

  const handleRequestReplenishment = (product: BoutiqueProduct) => {
    setSelectedProduct(product)
    setRequestQuantity(1)
    setRequestReason('')
    setRequestPriority('MEDIUM')
    setShowRequestModal(true)
  }

  const handleSubmitRequest = async () => {
    if (!selectedProduct) return

    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch('/api/boutique/replenishment-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify({
          warehouseProductId: selectedProduct.warehouseProduct.id,
          quantity: requestQuantity,
          reason: requestReason
        }),
      })

      if (response.ok) {
        toast.success('Demande de réapprovisionnement envoyée avec succès!')
        setShowRequestModal(false)
        setSelectedProduct(null)
        fetchData() // Rafraîchir les données
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors de l\'envoi de la demande')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de l\'envoi de la demande')
    }
  }

  const getStockStatus = (quantity: number) => {
    if (quantity === 0) return { status: 'Rupture', color: 'text-error', bg: 'bg-error/10' }
    if (quantity <= 5) return { status: 'Stock faible', color: 'text-warning', bg: 'bg-warning/10' }
    return { status: 'En stock', color: 'text-success', bg: 'bg-success/10' }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'URGENT': return 'badge-error'
      case 'HIGH': return 'badge-warning'
      case 'MEDIUM': return 'badge-info'
      case 'LOW': return 'badge-success'
      default: return 'badge-info'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'badge-warning'
      case 'APPROVED': return 'badge-success'
      case 'REJECTED': return 'badge-error'
      case 'FULFILLED': return 'badge-info'
      default: return 'badge-warning'
    }
  }

  if (loading) {
    return (
      <Wrapper>
        <div className="flex items-center justify-center min-h-screen">
          <div className="loading loading-spinner loading-lg"></div>
        </div>
      </Wrapper>
    )
  }

  return (
    <Wrapper>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Link 
              href="/"
              className="btn btn-ghost btn-sm"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Retour
            </Link>
            <TrendingUp className="w-8 h-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold">Demande de Réapprovisionnement</h1>
              <p className="text-base-content/70">Demander du stock au grand dépôt</p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="stat bg-base-100 rounded-lg shadow">
            <div className="stat-figure text-warning">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <div className="stat-title">Stock Faible</div>
            <div className="stat-value text-warning">
              {products.filter(p => p.quantity > 0 && p.quantity <= 5).length}
            </div>
            <div className="stat-desc">À réapprovisionner</div>
          </div>

          <div className="stat bg-base-100 rounded-lg shadow">
            <div className="stat-figure text-error">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <div className="stat-title">Rupture</div>
            <div className="stat-value text-error">
              {products.filter(p => p.quantity === 0).length}
            </div>
            <div className="stat-desc">Urgent</div>
          </div>

          <div className="stat bg-base-100 rounded-lg shadow">
            <div className="stat-figure text-info">
              <Clock className="w-8 h-8" />
            </div>
            <div className="stat-title">Demandes en Attente</div>
            <div className="stat-value text-info">
              {requests.filter(r => r.status === 'PENDING').length}
            </div>
            <div className="stat-desc">En cours de traitement</div>
          </div>

          <div className="stat bg-base-100 rounded-lg shadow">
            <div className="stat-figure text-success">
              <Send className="w-8 h-8" />
            </div>
            <div className="stat-title">Demandes Approuvées</div>
            <div className="stat-value text-success">
              {requests.filter(r => r.status === 'APPROVED').length}
            </div>
            <div className="stat-desc">En cours de livraison</div>
          </div>
        </div>

        {/* Products Needing Replenishment */}
        <div className="card bg-base-100 shadow">
          <div className="card-body">
            <h2 className="card-title">Produits Nécessitant un Réapprovisionnement</h2>
            
            {products.filter(p => p.quantity <= 5).length === 0 ? (
              <div className="text-center py-8">
                <Package className="w-16 h-16 text-success mx-auto mb-4" />
                <p className="text-base-content/70">Tous vos produits sont bien approvisionnés !</p>
                <p className="text-sm text-base-content/50">Aucune demande de réapprovisionnement nécessaire</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table table-zebra">
                  <thead>
                    <tr>
                      <th>Produit</th>
                      <th>Stock Actuel</th>
                      <th>Statut</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products
                      .filter(p => p.quantity <= 5)
                      .map((product) => {
                        const stockStatus = getStockStatus(product.quantity)
                        return (
                          <tr key={product.id}>
                            <td>
                              <div className="flex items-center gap-3">
                                <ProductImage 
                                  src={product.warehouseProduct.imageUrl} 
                                  alt={product.warehouseProduct.name}
                                  heightClass="h-12"
                                  widthClass="w-12"
                                />
                                <div>
                                  <p className="font-medium">{product.warehouseProduct.name}</p>
                                  <p className="text-sm text-base-content/70">
                                    {product.warehouseProduct.category?.name || 'Sans catégorie'}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td>
                              <div className="text-right">
                                <p className="font-bold text-lg">
                                  {product.quantity} {product.warehouseProduct.unit}
                                </p>
                              </div>
                            </td>
                            <td>
                              <span className={`badge ${stockStatus.bg} ${stockStatus.color}`}>
                                {stockStatus.status}
                              </span>
                            </td>
                            <td>
                              <button 
                                className="btn btn-sm btn-warning"
                                onClick={() => handleRequestReplenishment(product)}
                              >
                                <TrendingUp className="w-4 h-4" />
                                Demander
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Recent Requests */}
        {requests.length > 0 && (
          <div className="card bg-base-100 shadow">
            <div className="card-body">
              <h2 className="card-title">Demandes Récentes</h2>
              <div className="space-y-3">
                {requests.slice(0, 10).map((request) => (
                  <div key={request.id} className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
                    <div className="flex items-center gap-3">
                      <ProductImage 
                        src={request.warehouseProduct.imageUrl} 
                        alt={request.warehouseProduct.name}
                        heightClass="h-10"
                        widthClass="w-10"
                      />
                      <div>
                        <p className="font-medium">{request.warehouseProduct.name}</p>
                        <p className="text-sm text-base-content/70">
                          Quantité: {request.quantity} {request.warehouseProduct.unit}
                        </p>
                        <p className="text-xs text-base-content/50">
                          {request.reason}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex gap-2 mb-2">
                        <span className={`badge ${getPriorityColor(request.priority)}`}>
                          {request.priority}
                        </span>
                        <span className={`badge ${getStatusColor(request.status)}`}>
                          {request.status}
                        </span>
                      </div>
                      <p className="text-xs text-base-content/70">
                        {new Date(request.createdAt).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Request Modal */}
        {showRequestModal && selectedProduct && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Demande de Réapprovisionnement</h2>
                <button 
                  onClick={() => setShowRequestModal(false)}
                  className="btn btn-sm btn-circle btn-ghost"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600 mb-2">
                    Produit: <strong>{selectedProduct.warehouseProduct.name}</strong>
                  </p>
                  <p className="text-sm text-gray-600">
                    Stock actuel: <strong>{selectedProduct.quantity} {selectedProduct.warehouseProduct.unit}</strong>
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Quantité demandée *</label>
                  <input 
                    type="number" 
                    className="input input-bordered w-full"
                    min="1"
                    value={requestQuantity}
                    onChange={(e) => setRequestQuantity(parseInt(e.target.value) || 1)}
                    placeholder="Quantité souhaitée"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Priorité *</label>
                  <select 
                    className="select select-bordered w-full"
                    value={requestPriority}
                    onChange={(e) => setRequestPriority(e.target.value)}
                  >
                    <option value="LOW">Faible</option>
                    <option value="MEDIUM">Moyenne</option>
                    <option value="HIGH">Élevée</option>
                    <option value="URGENT">Urgente</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Motif de la demande *</label>
                  <textarea 
                    className="textarea textarea-bordered w-full"
                    placeholder="Expliquez pourquoi vous avez besoin de ce stock..."
                    value={requestReason}
                    onChange={(e) => setRequestReason(e.target.value)}
                    rows={3}
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  onClick={() => setShowRequestModal(false)}
                  className="btn btn-ghost flex-1"
                >
                  Annuler
                </button>
                <button 
                  onClick={handleSubmitRequest}
                  className="btn btn-primary flex-1"
                  disabled={!requestReason.trim()}
                >
                  <Send className="w-4 h-4 mr-2" />
                  Envoyer la Demande
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Wrapper>
  )
}

export default RequestStockPage
