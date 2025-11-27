"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../../components/Wrapper'
import { useAuth } from '../../contexts/AuthContext';
import { AlertTriangle, Plus, Clock, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { toast } from 'react-toastify';
import ProductImage from '../../components/ProductImage'

interface ProductReturn {
  id: string
  quantity: number
  condition: string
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
    id: string
    name: string
    imageUrl: string
    unit: string
  }
}

interface DeliveryPersonStock {
  id: string
  quantity: number
  reservedQuantity: number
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

const ProductReturnsPage = () => {
  const { user } = useAuth()
  const [returns, setReturns] = useState<ProductReturn[]>([])
  const [stock, setStock] = useState<DeliveryPersonStock[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    warehouseProductId: '',
    quantity: 1,
    condition: '',
    reason: '',
    notes: ''
  })

  const fetchData = async () => {
    try {
      const [returnsRes, stockRes] = await Promise.all([
        fetch(`/api/delivery-persons/${user?.id}/returns`),
        fetch(`/api/delivery-persons/${user?.id}/stock`)
      ])

      if (returnsRes.ok) {
        const returnsData = await returnsRes.json()
        setReturns(returnsData)
      }

      if (stockRes.ok) {
        const stockData = await stockRes.json()
        setStock(stockData)
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors du chargement des données')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user?.id) {
      fetchData()
    }
  }, [user?.id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.warehouseProductId || !formData.quantity || !formData.condition || !formData.reason) {
      toast.error('Veuillez remplir tous les champs obligatoires')
      return
    }

    // Vérifier que la quantité ne dépasse pas le stock disponible
    const selectedStock = stock.find(s => s.warehouseProduct.id === formData.warehouseProductId)
    const availableQuantity = selectedStock ? selectedStock.quantity - selectedStock.reservedQuantity : 0
    
    if (formData.quantity > availableQuantity) {
      toast.error(`Quantité trop élevée. Stock disponible: ${availableQuantity}`)
      return
    }

    try {
      const response = await fetch(`/api/delivery-persons/${user?.id}/returns`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      })

      if (response.ok) {
        toast.success('Demande de retour créée avec succès !')
        setShowForm(false)
        setFormData({
          warehouseProductId: '',
          quantity: 1,
          condition: '',
          reason: '',
          notes: ''
        })
        fetchData()
      } else {
        const error = await response.json()
        toast.error(error.message || 'Erreur lors de la création du retour')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de la création du retour')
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

  const getConditionBadge = (condition: string) => {
    switch (condition) {
      case 'GOOD':
        return { className: 'badge-success', text: 'Bon état' }
      case 'DAMAGED':
        return { className: 'badge-warning', text: 'Endommagé' }
      case 'EXPIRED':
        return { className: 'badge-error', text: 'Expiré' }
      case 'DEFECTIVE':
        return { className: 'badge-error', text: 'Défectueux' }
      default:
        return { className: 'badge-neutral', text: condition }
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

  return (
    <Wrapper>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold">Retours de Produits</h1>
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
              disabled={stock.length === 0}
            >
              <Plus className="w-4 h-4" />
              Nouveau Retour
            </button>
          </div>
        </div>

        {/* Returns List */}
        {returns.length === 0 ? (
          <div className="card bg-base-100 shadow">
            <div className="card-body text-center">
              <AlertTriangle className="w-16 h-16 text-base-content/30 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Aucun retour</h3>
              <p className="text-base-content/70 mb-4">
                Vous n'avez pas encore fait de retour de produits.
              </p>
              {stock.length > 0 ? (
                <button 
                  onClick={() => setShowForm(true)}
                  className="btn btn-primary"
                >
                  <Plus className="w-4 h-4" />
                  Créer un retour
                </button>
              ) : (
                <p className="text-warning">
                  Vous devez avoir du stock pour pouvoir faire un retour.
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="card bg-base-100 shadow">
            <div className="card-body">
              <h2 className="card-title mb-4">Mes Retours</h2>
              <div className="overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Produit</th>
                      <th>Quantité</th>
                      <th>État</th>
                      <th>Raison</th>
                      <th>Statut</th>
                      <th>Date</th>
                      <th>Traité par</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {returns.map((returnItem) => {
                      const statusBadge = getStatusBadge(returnItem.status)
                      const conditionBadge = getConditionBadge(returnItem.condition)
                      const StatusIcon = statusBadge.icon
                      return (
                        <tr key={returnItem.id}>
                          <td>
                            <div className="flex items-center gap-3">
                              <ProductImage 
                                src={returnItem.warehouseProduct.imageUrl}
                                alt={returnItem.warehouseProduct.name}
                                className="w-10 h-10 rounded"
                              />
                              <div>
                                <div className="font-semibold">{returnItem.warehouseProduct.name}</div>
                                <div className="text-sm text-base-content/70">
                                  {returnItem.warehouseProduct.unit}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="font-semibold">{returnItem.quantity}</span>
                          </td>
                          <td>
                            <span className={`badge ${conditionBadge.className}`}>
                              {conditionBadge.text}
                            </span>
                          </td>
                          <td>
                            <span className="text-sm">{returnItem.reason}</span>
                          </td>
                          <td>
                            <span className={`badge ${statusBadge.className} flex items-center gap-1`}>
                              <StatusIcon className="w-3 h-3" />
                              {statusBadge.text}
                            </span>
                          </td>
                          <td>
                            <div className="text-sm">
                              <div>{new Date(returnItem.createdAt).toLocaleDateString('fr-FR')}</div>
                              <div className="text-base-content/70">
                                {new Date(returnItem.createdAt).toLocaleTimeString('fr-FR')}
                              </div>
                            </div>
                          </td>
                          <td>
                            {returnItem.processedBy ? (
                              <span className="text-sm">
                                {returnItem.processedBy.firstName} {returnItem.processedBy.lastName}
                              </span>
                            ) : (
                              <span className="text-base-content/50">-</span>
                            )}
                          </td>
                          <td>
                            {returnItem.notes ? (
                              <span className="text-sm">{returnItem.notes}</span>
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

        {/* New Return Modal */}
        {showForm && (
          <div className="modal modal-open">
            <div className="modal-box">
              <h3 className="font-bold text-lg mb-4">Nouveau Retour de Produit</h3>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Produit à retourner *</span>
                  </label>
                  <select 
                    className="select select-bordered"
                    value={formData.warehouseProductId}
                    onChange={(e) => setFormData({...formData, warehouseProductId: e.target.value})}
                    required
                  >
                    <option value="">Sélectionner un produit</option>
                    {stock.map((item) => {
                      const available = item.quantity - item.reservedQuantity
                      return (
                        <option key={item.warehouseProduct.id} value={item.warehouseProduct.id}>
                          {item.warehouseProduct.name} - Stock disponible: {available} {item.warehouseProduct.unit}
                        </option>
                      )
                    })}
                  </select>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Quantité à retourner *</span>
                  </label>
                  <input 
                    type="number" 
                    className="input input-bordered"
                    min="1"
                    max={formData.warehouseProductId ? 
                      (stock.find(s => s.warehouseProduct.id === formData.warehouseProductId)?.quantity || 0) - 
                      (stock.find(s => s.warehouseProduct.id === formData.warehouseProductId)?.reservedQuantity || 0)
                      : 0
                    }
                    value={formData.quantity}
                    onChange={(e) => setFormData({...formData, quantity: parseInt(e.target.value)})}
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">État du produit *</span>
                  </label>
                  <select 
                    className="select select-bordered"
                    value={formData.condition}
                    onChange={(e) => setFormData({...formData, condition: e.target.value})}
                    required
                  >
                    <option value="">Sélectionner l'état</option>
                    <option value="GOOD">Bon état</option>
                    <option value="DAMAGED">Endommagé</option>
                    <option value="EXPIRED">Expiré</option>
                    <option value="DEFECTIVE">Défectueux</option>
                  </select>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Raison du retour *</span>
                  </label>
                  <select 
                    className="select select-bordered"
                    value={formData.reason}
                    onChange={(e) => setFormData({...formData, reason: e.target.value})}
                    required
                  >
                    <option value="">Sélectionner une raison</option>
                    <option value="Commande annulée">Commande annulée</option>
                    <option value="Produit non livré">Produit non livré</option>
                    <option value="Produit défectueux">Produit défectueux</option>
                    <option value="Produit expiré">Produit expiré</option>
                    <option value="Erreur de commande">Erreur de commande</option>
                    <option value="Client indisponible">Client indisponible</option>
                    <option value="Adresse incorrecte">Adresse incorrecte</option>
                    <option value="Autre">Autre</option>
                  </select>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Notes supplémentaires</span>
                  </label>
                  <textarea 
                    className="textarea textarea-bordered"
                    placeholder="Ajoutez des détails sur le retour..."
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
                    Créer le retour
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

export default ProductReturnsPage
