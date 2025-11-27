"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../../components/Wrapper'
import { useAuth } from '../../contexts/AuthContext'
import { CheckCircle, XCircle, Eye, Calendar, User, Package, AlertTriangle, Filter } from 'lucide-react'
import { toast } from 'react-toastify'

interface Delivery {
  _id: string
  orderNumber: string
  deliveryPerson: {
    _id: string
    firstName: string
    lastName: string
    phone: string
  }
  client: {
    firstName: string
    lastName: string
    phone: string
    address?: string
  }
  totalAmount: number
  status: string
  deliveredAt?: Date
  cancelledAt?: Date
  cancellationReason?: string
  validatedAt?: Date
  validatedBy?: {
    firstName: string
    lastName: string
  }
  items: Array<{
    warehouseProduct: {
      name: string
    }
    quantity: number
    unitPrice: number
    totalPrice: number
  }>
}

export default function ValidateDeliveriesPage() {
  const { user } = useAuth()
  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [filterStatus, setFilterStatus] = useState('ALL') // ALL, VALIDATED, CANCELLED, PENDING
  const [filterDeliveryPerson, setFilterDeliveryPerson] = useState('')
  const [deliveryPersons, setDeliveryPersons] = useState<any[]>([])
  const [selectedDelivery, setSelectedDelivery] = useState<Delivery | null>(null)
  const [showDetailModal, setShowDetailModal] = useState(false)

  useEffect(() => {
    if (user?.email) {
      fetchDeliveries()
      fetchDeliveryPersons()
    }
  }, [user?.email, selectedDate])

  const fetchDeliveries = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`/api/cashier/deliveries?date=${selectedDate}`, {
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        }
      })

      if (response.ok) {
        const data = await response.json()
        setDeliveries(data.deliveries || [])
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors du chargement des livraisons')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors du chargement des livraisons')
    } finally {
      setLoading(false)
    }
  }

  const fetchDeliveryPersons = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch('/api/users?role=LIVREUR', {
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        }
      })

      if (response.ok) {
        const data = await response.json()
        setDeliveryPersons(data || [])
      }
    } catch (error) {
      console.error('Erreur lors du chargement des livreurs:', error)
    }
  }

  const handleViewDetails = (delivery: Delivery) => {
    setSelectedDelivery(delivery)
    setShowDetailModal(true)
  }

  const handleValidateDelivery = async (deliveryId: string) => {
    if (!confirm('Confirmer la validation de cette livraison ?')) return

    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`/api/cashier/deliveries/${deliveryId}/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        }
      })

      if (response.ok) {
        toast.success('✅ Livraison validée avec succès')
        fetchDeliveries()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors de la validation')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de la validation')
    }
  }

  // Filtrage
  const filteredDeliveries = deliveries.filter(delivery => {
    if (filterDeliveryPerson && delivery.deliveryPerson._id !== filterDeliveryPerson) {
      return false
    }
    
    if (filterStatus === 'VALIDATED' && !delivery.validatedAt) {
      return false
    }
    if (filterStatus === 'CANCELLED' && delivery.status !== 'CANCELLED') {
      return false
    }
    if (filterStatus === 'PENDING' && (delivery.validatedAt || delivery.status === 'CANCELLED')) {
      return false
    }
    
    return true
  })

  // Stats
  const validatedCount = deliveries.filter(d => d.validatedAt).length
  const cancelledCount = deliveries.filter(d => d.status === 'CANCELLED').length
  const pendingCount = deliveries.filter(d => !d.validatedAt && d.status !== 'CANCELLED').length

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
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <CheckCircle className="w-8 h-8 text-success" />
              Validation des Livraisons
            </h1>
            <p className="text-base-content/70">Livraisons des livreurs de ma boutique</p>
          </div>
          <div className="form-control">
            <label className="label">
              <span className="label-text">Date</span>
            </label>
            <input
              type="date"
              className="input input-bordered"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              max={new Date().toISOString().split('T')[0]}
            />
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="stat bg-base-100 shadow rounded-lg">
            <div className="stat-figure text-primary">
              <Package className="w-8 h-8" />
            </div>
            <div className="stat-title">Total</div>
            <div className="stat-value text-primary">{deliveries.length}</div>
            <div className="stat-desc">Livraisons</div>
          </div>

          <div className="stat bg-base-100 shadow rounded-lg">
            <div className="stat-figure text-success">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div className="stat-title">Validées</div>
            <div className="stat-value text-success">{validatedCount}</div>
            <div className="stat-desc">Confirmées</div>
          </div>

          <div className="stat bg-base-100 shadow rounded-lg">
            <div className="stat-figure text-error">
              <XCircle className="w-8 h-8" />
            </div>
            <div className="stat-title">Annulées</div>
            <div className="stat-value text-error">{cancelledCount}</div>
            <div className="stat-desc">Avec motif</div>
          </div>

          <div className="stat bg-base-100 shadow rounded-lg">
            <div className="stat-figure text-warning">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <div className="stat-title">En attente</div>
            <div className="stat-value text-warning">{pendingCount}</div>
            <div className="stat-desc">À valider</div>
          </div>
        </div>

        {/* Filtres */}
        <div className="card bg-base-100 shadow">
          <div className="card-body">
            <div className="flex items-center gap-2 mb-4">
              <Filter className="w-5 h-5" />
              <h3 className="card-title">Filtres</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Livreur</span>
                </label>
                <select
                  className="select select-bordered"
                  value={filterDeliveryPerson}
                  onChange={(e) => setFilterDeliveryPerson(e.target.value)}
                >
                  <option value="">Tous les livreurs</option>
                  {deliveryPersons.map(dp => (
                    <option key={dp._id} value={dp._id}>
                      {dp.firstName} {dp.lastName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text">Statut</span>
                </label>
                <select
                  className="select select-bordered"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="ALL">Toutes</option>
                  <option value="VALIDATED">Validées</option>
                  <option value="CANCELLED">Annulées</option>
                  <option value="PENDING">En attente</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Liste */}
        <div className="card bg-base-100 shadow">
          <div className="card-body">
            <h2 className="card-title mb-4">Liste des livraisons</h2>
            {filteredDeliveries.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                Aucune livraison trouvée pour cette date
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table table-zebra">
                  <thead>
                    <tr>
                      <th>N° Commande</th>
                      <th>Livreur</th>
                      <th>Client</th>
                      <th>Montant</th>
                      <th>Statut</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDeliveries.map((delivery) => (
                      <tr key={delivery._id}>
                        <td className="font-mono font-bold">{delivery.orderNumber}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="avatar placeholder">
                              <div className="bg-neutral text-neutral-content rounded-full w-8">
                                <span className="text-xs">
                                  {delivery.deliveryPerson.firstName[0]}{delivery.deliveryPerson.lastName[0]}
                                </span>
                              </div>
                            </div>
                            <div>
                              <div className="font-bold text-sm">
                                {delivery.deliveryPerson.firstName} {delivery.deliveryPerson.lastName}
                              </div>
                              <div className="text-xs opacity-50">{delivery.deliveryPerson.phone}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="font-medium">{delivery.client.firstName} {delivery.client.lastName}</div>
                          <div className="text-sm opacity-50">{delivery.client.phone}</div>
                        </td>
                        <td className="font-bold">{delivery.totalAmount.toLocaleString()} FCFA</td>
                        <td>
                          {delivery.status === 'CANCELLED' ? (
                            <div className="flex flex-col gap-1">
                              <span className="badge badge-error gap-2">
                                <XCircle className="w-3 h-3" />
                                Annulée
                              </span>
                              {delivery.cancellationReason && (
                                <span className="text-xs text-error italic">
                                  {delivery.cancellationReason}
                                </span>
                              )}
                            </div>
                          ) : delivery.validatedAt ? (
                            <span className="badge badge-success gap-2">
                              <CheckCircle className="w-3 h-3" />
                              Validée
                            </span>
                          ) : (
                            <span className="badge badge-warning gap-2">
                              <AlertTriangle className="w-3 h-3" />
                              En attente
                            </span>
                          )}
                        </td>
                        <td>
                          {delivery.deliveredAt ? (
                            new Date(delivery.deliveredAt).toLocaleString('fr-FR', {
                              day: '2-digit',
                              month: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit'
                            })
                          ) : '-'}
                        </td>
                        <td>
                          <div className="flex gap-2">
                            <button
                              className="btn btn-sm btn-ghost"
                              onClick={() => handleViewDetails(delivery)}
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {!delivery.validatedAt && delivery.status !== 'CANCELLED' && (
                              <button
                                className="btn btn-sm btn-success"
                                onClick={() => handleValidateDelivery(delivery._id)}
                              >
                                <CheckCircle className="w-4 h-4" />
                                Valider
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Modal Détails */}
        {showDetailModal && selectedDelivery && (
          <dialog open className="modal">
            <div className="modal-box max-w-2xl">
              <h3 className="font-bold text-lg mb-4">Détails de la Livraison</h3>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">N° Commande</p>
                    <p className="font-bold font-mono">{selectedDelivery.orderNumber}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Statut</p>
                    <div>
                      {selectedDelivery.status === 'CANCELLED' ? (
                        <span className="badge badge-error">Annulée</span>
                      ) : selectedDelivery.validatedAt ? (
                        <span className="badge badge-success">Validée</span>
                      ) : (
                        <span className="badge badge-warning">En attente</span>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-gray-600">Livreur</p>
                  <p className="font-bold">
                    {selectedDelivery.deliveryPerson.firstName} {selectedDelivery.deliveryPerson.lastName}
                  </p>
                  <p className="text-sm text-gray-500">{selectedDelivery.deliveryPerson.phone}</p>
                </div>

                <div>
                  <p className="text-sm text-gray-600">Client</p>
                  <p className="font-bold">
                    {selectedDelivery.client.firstName} {selectedDelivery.client.lastName}
                  </p>
                  <p className="text-sm text-gray-500">{selectedDelivery.client.phone}</p>
                  {selectedDelivery.client.address && (
                    <p className="text-sm text-gray-500">📍 {selectedDelivery.client.address}</p>
                  )}
                </div>

                <div>
                  <p className="text-sm text-gray-600 mb-2">Produits</p>
                  <div className="space-y-2">
                    {selectedDelivery.items.map((item, index) => (
                      <div key={index} className="flex justify-between p-2 bg-gray-50 rounded">
                        <div>
                          <p className="font-medium">{item.warehouseProduct.name}</p>
                          <p className="text-sm text-gray-500">Quantité: {item.quantity}</p>
                        </div>
                        <p className="font-bold">{item.totalPrice.toLocaleString()} FCFA</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-between items-center pt-4 border-t">
                  <span className="text-lg font-bold">Total:</span>
                  <span className="text-lg font-bold text-success">
                    {selectedDelivery.totalAmount.toLocaleString()} FCFA
                  </span>
                </div>

                {selectedDelivery.deliveredAt && (
                  <div>
                    <p className="text-sm text-gray-600">Date de livraison</p>
                    <p className="font-bold">
                      {new Date(selectedDelivery.deliveredAt).toLocaleString('fr-FR')}
                    </p>
                  </div>
                )}

                {selectedDelivery.validatedAt && (
                  <div>
                    <p className="text-sm text-gray-600">Validée le</p>
                    <p className="font-bold">
                      {new Date(selectedDelivery.validatedAt).toLocaleString('fr-FR')}
                    </p>
                    {selectedDelivery.validatedBy && (
                      <p className="text-sm text-gray-500">
                        Par: {selectedDelivery.validatedBy.firstName} {selectedDelivery.validatedBy.lastName}
                      </p>
                    )}
                  </div>
                )}

                {selectedDelivery.status === 'CANCELLED' && selectedDelivery.cancellationReason && (
                  <div className="alert alert-error">
                    <XCircle className="w-5 h-5" />
                    <div>
                      <p className="font-bold">Motif d'annulation:</p>
                      <p>{selectedDelivery.cancellationReason}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="modal-action">
                {!selectedDelivery.validatedAt && selectedDelivery.status !== 'CANCELLED' && (
                  <button
                    className="btn btn-success"
                    onClick={() => {
                      handleValidateDelivery(selectedDelivery._id)
                      setShowDetailModal(false)
                    }}
                  >
                    <CheckCircle className="w-4 h-4" />
                    Valider
                  </button>
                )}
                <button
                  className="btn"
                  onClick={() => {
                    setShowDetailModal(false)
                    setSelectedDelivery(null)
                  }}
                >
                  Fermer
                </button>
              </div>
            </div>
            <form method="dialog" className="modal-backdrop">
              <button onClick={() => setShowDetailModal(false)}>close</button>
            </form>
          </dialog>
        )}
      </div>
    </Wrapper>
  )
}

