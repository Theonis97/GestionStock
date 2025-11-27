"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../../components/Wrapper'
import { useAuth } from '../../contexts/AuthContext';
import { Package, AlertTriangle, TrendingUp, Eye, ArrowLeft } from 'lucide-react';
import Link from 'next/link'
import { toast } from 'react-toastify';
import ProductImage from '../../components/ProductImage'

interface BoutiqueProduct {
  _id: string
  id?: string // Alias pour compatibilité
  quantity: number
  warehouseProduct: {
    _id: string
    id?: string // Alias pour compatibilité
    name: string
    description: string
    unit: string
    imageUrl: string
    category: {
      name: string
    }
  }
}

const BoutiqueProductsPage = () => {
  const { user } = useAuth()
  const [products, setProducts] = useState<BoutiqueProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [showRequestModal, setShowRequestModal] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<BoutiqueProduct | null>(null)
  const [requestQuantity, setRequestQuantity] = useState(1)
  const [requestReason, setRequestReason] = useState('')
  const [requestPriority, setRequestPriority] = useState('MEDIUM')

  const fetchProducts = async () => {
    try {
      if (!user?.boutiqueId) return

      const token = localStorage.getItem('auth_token')
      const response = await fetch(`/api/boutiques/${user.boutiqueId}/stock`, {
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
      })
      if (response.ok) {
        const data = await response.json()
        setProducts(data)
      } else {
        toast.error('Erreur lors du chargement des produits')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors du chargement des produits')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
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
          warehouseProductId: selectedProduct.warehouseProduct._id || selectedProduct.warehouseProduct.id,
          quantity: requestQuantity,
          reason: requestReason
        }),
      })

      if (response.ok) {
        toast.success('Demande de réapprovisionnement envoyée avec succès!')
        setShowRequestModal(false)
        setSelectedProduct(null)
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
            <Package className="w-8 h-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold">Mes Produits</h1>
              <p className="text-base-content/70">Gestion du stock de votre boutique</p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="stat bg-base-100 rounded-lg shadow">
            <div className="stat-figure text-primary">
              <Package className="w-8 h-8" />
            </div>
            <div className="stat-title">Total Produits</div>
            <div className="stat-value text-primary">{products.length}</div>
            <div className="stat-desc">Types différents</div>
          </div>

          <div className="stat bg-base-100 rounded-lg shadow">
            <div className="stat-figure text-success">
              <Package className="w-8 h-8" />
            </div>
            <div className="stat-title">En Stock</div>
            <div className="stat-value text-success">
              {products.filter(p => p.quantity > 5).length}
            </div>
            <div className="stat-desc">Stock suffisant</div>
          </div>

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
        </div>

        {/* Products Table */}
        <div className="card bg-base-100 shadow">
          <div className="card-body">
            <h2 className="card-title">Liste des Produits</h2>
            
            {products.length === 0 ? (
              <div className="text-center py-8">
                <Package className="w-16 h-16 text-base-content/30 mx-auto mb-4" />
                <p className="text-base-content/70">Aucun produit en stock</p>
                <p className="text-sm text-base-content/50">Contactez le gestionnaire de stock pour obtenir des produits</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table table-zebra">
                  <thead>
                    <tr>
                      <th>Produit</th>
                      <th>Catégorie</th>
                      <th>Stock Actuel</th>
                      <th>Statut</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product, index) => {
                      const stockStatus = getStockStatus(product.quantity)
                      const productKey = product._id || product.id || `product-${index}`
                      return (
                        <tr key={productKey}>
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
                                  {product.warehouseProduct.description}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="badge badge-outline">
                              {product.warehouseProduct.category?.name || 'Sans catégorie'}
                            </span>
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
                            <div className="flex gap-2">
                              <button 
                                className="btn btn-sm btn-info"
                                onClick={() => {/* Voir détails */}}
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button 
                                className="btn btn-sm btn-warning"
                                onClick={() => handleRequestReplenishment(product)}
                              >
                                <TrendingUp className="w-4 h-4" />
                                Demander
                              </button>
                            </div>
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

        {/* Request Replenishment Modal */}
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

export default BoutiqueProductsPage
