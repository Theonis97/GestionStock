"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../../../components/Wrapper'
import { useAuth } from '../../../contexts/AuthContext';
import { Package, Plus, RefreshCw, ArrowLeft } from 'lucide-react';
import { toast } from 'react-toastify';
import { useRouter } from 'next/navigation';
import Link from 'next/link'
import EmptyState from '../../../components/EmptyState'
import ProductImage from '../../../components/ProductImage'

interface StockItem {
  id: string
  quantity: number
  reservedQuantity: number
  warehouseProduct: {
    id: string
    name: string
    imageUrl: string
    unit: string
    price: number
    category: {
      name: string
    }
  }
  updatedAt: string
}

interface ReplenishmentRequest {
  id: string
  quantity: number
  reason?: string
  status: string
  createdAt: string
  warehouseProduct: {
    id: string
    name: string
    imageUrl: string
    category: {
      name: string
    }
  }
}

interface ProductReturn {
  id: string
  quantity: number
  condition: string
  reason?: string
  status: string
  createdAt: string
  warehouseProduct: {
    id: string
    name: string
    imageUrl: string
    category: {
      name: string
    }
  }
}

const DeliveryPersonStockPage = () => {
  const { user } = useAuth()
  const router = useRouter()
  const [stock, setStock] = useState<StockItem[]>([])
  const [replenishmentRequests, setReplenishmentRequests] = useState<ReplenishmentRequest[]>([])
  const [productReturns, setProductReturns] = useState<ProductReturn[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('stock')

  // Form states
  const [showReplenishmentForm, setShowReplenishmentForm] = useState(false)
  const [showReturnForm, setShowReturnForm] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<StockItem | null>(null)
  const [replenishmentForm, setReplenishmentForm] = useState({
    quantity: 1,
    reason: '',
    notes: ''
  })
  const [returnForm, setReturnForm] = useState({
    quantity: 1,
    condition: 'GOOD',
    reason: '',
    notes: ''
  })

  const fetchData = async () => {
    try {
      if (!user?.id) return

      const [stockRes, requestsRes, returnsRes] = await Promise.all([
        fetch(`/api/delivery-persons/${user.id}/stock`),
        fetch(`/api/delivery-persons/${user.id}/replenishment-requests`),
        fetch(`/api/delivery-persons/${user.id}/returns`)
      ])

      if (stockRes.ok) {
        const stockData = await stockRes.json()
        setStock(stockData)
      }

      if (requestsRes.ok) {
        const requestsData = await requestsRes.json()
        setReplenishmentRequests(requestsData)
      }

      if (returnsRes.ok) {
        const returnsData = await returnsRes.json()
        setProductReturns(returnsData)
      }
    } catch (error) {
      console.error('Erreur lors du chargement des données:', error)
      toast.error('Erreur lors du chargement des données')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [user])

  const handleReplenishmentRequest = async () => {
    if (!selectedProduct || !replenishmentForm.quantity) {
      toast.error('Veuillez sélectionner un produit et une quantité')
      return
    }

    try {
      const response = await fetch(`/api/delivery-persons/${user?.id}/replenishment-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          warehouseProductId: selectedProduct.warehouseProduct.id,
          quantity: replenishmentForm.quantity,
          reason: replenishmentForm.reason,
          notes: replenishmentForm.notes
        })
      })

      if (response.ok) {
        toast.success('Demande de réapprovisionnement envoyée')
        setShowReplenishmentForm(false)
        setSelectedProduct(null)
        setReplenishmentForm({ quantity: 1, reason: '', notes: '' })
        fetchData()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors de l\'envoi de la demande')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de l\'envoi de la demande')
    }
  }

  const handleProductReturn = async () => {
    if (!selectedProduct || !returnForm.quantity) {
      toast.error('Veuillez sélectionner un produit et une quantité')
      return
    }

    try {
      const response = await fetch(`/api/delivery-persons/${user?.id}/returns`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          warehouseProductId: selectedProduct.warehouseProduct.id,
          quantity: returnForm.quantity,
          condition: returnForm.condition,
          reason: returnForm.reason,
          notes: returnForm.notes
        })
      })

      if (response.ok) {
        toast.success('Demande de retour envoyée')
        setShowReturnForm(false)
        setSelectedProduct(null)
        setReturnForm({ quantity: 1, condition: 'GOOD', reason: '', notes: '' })
        fetchData()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors de l\'envoi du retour')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de l\'envoi du retour')
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'badge-warning'
      case 'APPROVED':
        return 'badge-success'
      case 'REJECTED':
        return 'badge-error'
      case 'PROCESSED':
        return 'badge-info'
      default:
        return 'badge-neutral'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'En attente'
      case 'APPROVED':
        return 'Approuvé'
      case 'REJECTED':
        return 'Rejeté'
      case 'PROCESSED':
        return 'Traité'
      default:
        return status
    }
  }

  const getConditionText = (condition: string) => {
    switch (condition) {
      case 'GOOD':
        return 'Bon état'
      case 'DAMAGED':
        return 'Endommagé'
      case 'EXPIRED':
        return 'Expiré'
      case 'DEFECTIVE':
        return 'Défectueux'
      default:
        return condition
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
        <div className="flex items-center gap-4">
          <Link href="/" className="btn btn-ghost btn-sm">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-3">
            <Package className="w-8 h-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold">Mon Stock Personnel</h1>
              <p className="text-base-content/70">Gestion de votre stock et demandes</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs tabs-bordered">
          <button 
            className={`tab ${activeTab === 'stock' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('stock')}
          >
            Stock ({stock.length})
          </button>
          <button 
            className={`tab ${activeTab === 'requests' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('requests')}
          >
            Demandes ({replenishmentRequests.length})
          </button>
          <button 
            className={`tab ${activeTab === 'returns' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('returns')}
          >
            Retours ({productReturns.length})
          </button>
        </div>

        {/* Stock Tab */}
        {activeTab === 'stock' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Stock Personnel</h2>
              <button 
                onClick={fetchData}
                className="btn btn-ghost btn-sm"
              >
                <RefreshCw className="w-4 h-4" />
                Actualiser
              </button>
            </div>

            {stock.length === 0 ? (
              <EmptyState
                icon={Package}
                title="Aucun stock"
                message="Vous n'avez aucun produit en stock pour le moment"
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="table table-zebra w-full">
                  <thead>
                    <tr>
                      <th>Produit</th>
                      <th>Catégorie</th>
                      <th>Stock Disponible</th>
                      <th>Réservé</th>
                      <th>Prix Unitaire</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stock.map((item) => (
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
                              <div className="text-sm opacity-50">{item.warehouseProduct.category?.name || 'Sans catégorie'}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-outline">{item.warehouseProduct.category?.name || 'Sans catégorie'}</span>
                        </td>
                        <td>
                          <div className="font-bold text-lg">
                            {item.quantity} {item.warehouseProduct.unit}
                          </div>
                        </td>
                        <td>
                          <div className="text-warning font-semibold">
                            {item.reservedQuantity} {item.warehouseProduct.unit}
                          </div>
                        </td>
                        <td>
                          <div className="font-semibold">
                            {item.warehouseProduct.price.toLocaleString()} FCFA
                          </div>
                        </td>
                        <td>
                          <div className="flex gap-2">
                            <button 
                              onClick={() => {
                                setSelectedProduct(item)
                                setShowReplenishmentForm(true)
                              }}
                              className="btn btn-primary btn-sm"
                            >
                              <Plus className="w-4 h-4" />
                              Demander
                            </button>
                            <button 
                              onClick={() => {
                                setSelectedProduct(item)
                                setShowReturnForm(true)
                              }}
                              className="btn btn-warning btn-sm"
                            >
                              Retourner
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Requests Tab */}
        {activeTab === 'requests' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Demandes de Réapprovisionnement</h2>
            
            {replenishmentRequests.length === 0 ? (
              <EmptyState
                icon={Package}
                title="Aucune demande"
                message="Vous n'avez fait aucune demande de réapprovisionnement"
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Produit</th>
                      <th>Quantité</th>
                      <th>Raison</th>
                      <th>Statut</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {replenishmentRequests.map((request) => (
                      <tr key={request.id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <ProductImage 
                              src={request.warehouseProduct.imageUrl} 
                              alt={request.warehouseProduct.name}
                            />
                            <div>
                              <div className="font-medium">{request.warehouseProduct.name}</div>
                              <div className="text-sm text-gray-500">{request.warehouseProduct.category?.name || 'Sans catégorie'}</div>
                            </div>
                          </div>
                        </td>
                        <td>{request.quantity}</td>
                        <td>{request.reason || '-'}</td>
                        <td>
                          <span className={`badge ${getStatusBadge(request.status)}`}>
                            {getStatusText(request.status)}
                          </span>
                        </td>
                        <td>{new Date(request.createdAt).toLocaleDateString('fr-FR')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Returns Tab */}
        {activeTab === 'returns' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Retours de Produits</h2>
            
            {productReturns.length === 0 ? (
              <EmptyState
                icon={Package}
                title="Aucun retour"
                message="Vous n'avez fait aucun retour de produit"
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Produit</th>
                      <th>Quantité</th>
                      <th>Condition</th>
                      <th>Raison</th>
                      <th>Statut</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productReturns.map((returnItem) => (
                      <tr key={returnItem.id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <ProductImage 
                              src={returnItem.warehouseProduct.imageUrl} 
                              alt={returnItem.warehouseProduct.name}
                            />
                            <div>
                              <div className="font-medium">{returnItem.warehouseProduct.name}</div>
                              <div className="text-sm text-gray-500">{returnItem.warehouseProduct.category?.name || 'Sans catégorie'}</div>
                            </div>
                          </div>
                        </td>
                        <td>{returnItem.quantity}</td>
                        <td>{getConditionText(returnItem.condition)}</td>
                        <td>{returnItem.reason || '-'}</td>
                        <td>
                          <span className={`badge ${getStatusBadge(returnItem.status)}`}>
                            {getStatusText(returnItem.status)}
                          </span>
                        </td>
                        <td>{new Date(returnItem.createdAt).toLocaleDateString('fr-FR')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Replenishment Request Modal */}
        {showReplenishmentForm && selectedProduct && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h3 className="text-lg font-bold mb-4">Demande de Réapprovisionnement</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Produit</label>
                  <div className="p-3 bg-gray-50 rounded">
                    <div className="flex items-center gap-3">
                      <ProductImage 
                        src={selectedProduct.warehouseProduct.imageUrl} 
                        alt={selectedProduct.warehouseProduct.name}
                      />
                      <div>
                        <div className="font-medium">{selectedProduct.warehouseProduct.name}</div>
                        <div className="text-sm text-gray-500">Stock actuel: {selectedProduct.quantity}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Quantité demandée</label>
                  <input
                    type="number"
                    min="1"
                    value={replenishmentForm.quantity}
                    onChange={(e) => setReplenishmentForm({...replenishmentForm, quantity: parseInt(e.target.value) || 1})}
                    className="w-full input input-bordered"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Raison</label>
                  <input
                    type="text"
                    value={replenishmentForm.reason}
                    onChange={(e) => setReplenishmentForm({...replenishmentForm, reason: e.target.value})}
                    className="w-full input input-bordered"
                    placeholder="Ex: Stock faible, commande importante..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Notes (optionnel)</label>
                  <textarea
                    value={replenishmentForm.notes}
                    onChange={(e) => setReplenishmentForm({...replenishmentForm, notes: e.target.value})}
                    className="w-full textarea textarea-bordered"
                    rows={3}
                    placeholder="Notes supplémentaires..."
                  />
                </div>

                <div className="flex gap-4">
                  <button 
                    onClick={() => setShowReplenishmentForm(false)}
                    className="btn btn-ghost flex-1"
                  >
                    Annuler
                  </button>
                  <button 
                    onClick={handleReplenishmentRequest}
                    className="btn btn-primary flex-1"
                  >
                    Envoyer la demande
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Return Modal */}
        {showReturnForm && selectedProduct && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h3 className="text-lg font-bold mb-4">Retour de Produit</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Produit</label>
                  <div className="p-3 bg-gray-50 rounded">
                    <div className="flex items-center gap-3">
                      <ProductImage 
                        src={selectedProduct.warehouseProduct.imageUrl} 
                        alt={selectedProduct.warehouseProduct.name}
                      />
                      <div>
                        <div className="font-medium">{selectedProduct.warehouseProduct.name}</div>
                        <div className="text-sm text-gray-500">Stock actuel: {selectedProduct.quantity}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Quantité à retourner</label>
                  <input
                    type="number"
                    min="1"
                    max={selectedProduct.quantity}
                    value={returnForm.quantity}
                    onChange={(e) => setReturnForm({...returnForm, quantity: parseInt(e.target.value) || 1})}
                    className="w-full input input-bordered"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Condition</label>
                  <select
                    value={returnForm.condition}
                    onChange={(e) => setReturnForm({...returnForm, condition: e.target.value})}
                    className="w-full select select-bordered"
                  >
                    <option value="GOOD">Bon état</option>
                    <option value="DAMAGED">Endommagé</option>
                    <option value="EXPIRED">Expiré</option>
                    <option value="DEFECTIVE">Défectueux</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Raison</label>
                  <input
                    type="text"
                    value={returnForm.reason}
                    onChange={(e) => setReturnForm({...returnForm, reason: e.target.value})}
                    className="w-full input input-bordered"
                    placeholder="Ex: Produit endommagé, non vendu..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Notes (optionnel)</label>
                  <textarea
                    value={returnForm.notes}
                    onChange={(e) => setReturnForm({...returnForm, notes: e.target.value})}
                    className="w-full textarea textarea-bordered"
                    rows={3}
                    placeholder="Notes supplémentaires..."
                  />
                </div>

                <div className="flex gap-4">
                  <button 
                    onClick={() => setShowReturnForm(false)}
                    className="btn btn-ghost flex-1"
                  >
                    Annuler
                  </button>
                  <button 
                    onClick={handleProductReturn}
                    className="btn btn-warning flex-1"
                  >
                    Envoyer le retour
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Wrapper>
  )
}

export default DeliveryPersonStockPage
