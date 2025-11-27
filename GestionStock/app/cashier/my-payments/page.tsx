"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../../components/Wrapper'
import { useAuth } from '../../contexts/AuthContext'
import { DollarSign, User, Calendar, CheckCircle, XCircle, Eye, Filter } from 'lucide-react'
import { toast } from 'react-toastify'

interface Payment {
  _id: string
  orderId: string
  orderNumber: string
  amount: number
  paymentMethod: string
  status: string
  paidAt: Date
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
  }
}

export default function MyPaymentsPage() {
  const { user } = useAuth()
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [filterDeliveryPerson, setFilterDeliveryPerson] = useState('')
  const [filterStatus, setFilterStatus] = useState('ALL')
  const [deliveryPersons, setDeliveryPersons] = useState<any[]>([])
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null)
  const [showDetailModal, setShowDetailModal] = useState(false)

  useEffect(() => {
    if (user?.email) {
      fetchPayments()
      fetchDeliveryPersons()
    }
  }, [user?.email, selectedDate])

  const fetchPayments = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`/api/cashier/payments?date=${selectedDate}`, {
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        }
      })

      if (response.ok) {
        const data = await response.json()
        setPayments(data.payments || [])
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors du chargement des paiements')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors du chargement des paiements')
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

  const handleViewDetails = (payment: Payment) => {
    setSelectedPayment(payment)
    setShowDetailModal(true)
  }

  // Filtrage des paiements
  const filteredPayments = payments.filter(payment => {
    if (filterDeliveryPerson && payment.deliveryPerson._id !== filterDeliveryPerson) {
      return false
    }
    if (filterStatus !== 'ALL' && payment.status !== filterStatus) {
      return false
    }
    return true
  })

  // Calculs des totaux
  const totalAmount = filteredPayments.reduce((sum, p) => sum + p.amount, 0)
  const paidCount = filteredPayments.filter(p => p.status === 'PAID').length
  const pendingCount = filteredPayments.filter(p => p.status === 'PENDING').length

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
              <DollarSign className="w-8 h-8 text-success" />
              Mes Paiements
            </h1>
            <p className="text-base-content/70">Paiements des livreurs de ma boutique</p>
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="stat bg-base-100 shadow rounded-lg">
            <div className="stat-figure text-success">
              <DollarSign className="w-8 h-8" />
            </div>
            <div className="stat-title">Total des paiements</div>
            <div className="stat-value text-success">{totalAmount.toLocaleString()} FCFA</div>
            <div className="stat-desc">{filteredPayments.length} paiements</div>
          </div>

          <div className="stat bg-base-100 shadow rounded-lg">
            <div className="stat-figure text-success">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div className="stat-title">Paiements effectués</div>
            <div className="stat-value text-success">{paidCount}</div>
            <div className="stat-desc">Payés</div>
          </div>

          <div className="stat bg-base-100 shadow rounded-lg">
            <div className="stat-figure text-warning">
              <XCircle className="w-8 h-8" />
            </div>
            <div className="stat-title">En attente</div>
            <div className="stat-value text-warning">{pendingCount}</div>
            <div className="stat-desc">Non payés</div>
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
                  <option value="ALL">Tous</option>
                  <option value="PAID">Payés</option>
                  <option value="PENDING">En attente</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Liste des paiements */}
        <div className="card bg-base-100 shadow">
          <div className="card-body">
            <h2 className="card-title mb-4">Liste des paiements</h2>
            {filteredPayments.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                Aucun paiement trouvé pour cette date
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table table-zebra">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Livreur</th>
                      <th>Client</th>
                      <th>N° Commande</th>
                      <th>Montant</th>
                      <th>Méthode</th>
                      <th>Statut</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPayments.map((payment) => (
                      <tr key={payment._id}>
                        <td>
                          {new Date(payment.paidAt).toLocaleString('fr-FR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="avatar placeholder">
                              <div className="bg-neutral text-neutral-content rounded-full w-8">
                                <span className="text-xs">
                                  {payment.deliveryPerson.firstName[0]}{payment.deliveryPerson.lastName[0]}
                                </span>
                              </div>
                            </div>
                            <div>
                              <div className="font-bold text-sm">
                                {payment.deliveryPerson.firstName} {payment.deliveryPerson.lastName}
                              </div>
                              <div className="text-xs opacity-50">{payment.deliveryPerson.phone}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="font-medium">{payment.client.firstName} {payment.client.lastName}</div>
                          <div className="text-sm opacity-50">{payment.client.phone}</div>
                        </td>
                        <td className="font-mono">{payment.orderNumber}</td>
                        <td className="font-bold text-success">{payment.amount.toLocaleString()} FCFA</td>
                        <td>
                          <span className="badge badge-outline">
                            {payment.paymentMethod === 'CASH' ? '💵 Espèces' :
                             payment.paymentMethod === 'MOBILE_MONEY' ? '📱 Mobile Money' :
                             payment.paymentMethod === 'CARD' ? '💳 Carte' :
                             payment.paymentMethod}
                          </span>
                        </td>
                        <td>
                          {payment.status === 'PAID' ? (
                            <span className="badge badge-success gap-2">
                              <CheckCircle className="w-3 h-3" />
                              Payé
                            </span>
                          ) : (
                            <span className="badge badge-warning gap-2">
                              <XCircle className="w-3 h-3" />
                              En attente
                            </span>
                          )}
                        </td>
                        <td>
                          <button
                            className="btn btn-sm btn-ghost"
                            onClick={() => handleViewDetails(payment)}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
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
        {showDetailModal && selectedPayment && (
          <dialog open className="modal">
            <div className="modal-box">
              <h3 className="font-bold text-lg mb-4">Détails du Paiement</h3>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">N° Commande</p>
                    <p className="font-bold font-mono">{selectedPayment.orderNumber}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Montant</p>
                    <p className="font-bold text-success">{selectedPayment.amount.toLocaleString()} FCFA</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-gray-600">Livreur</p>
                  <p className="font-bold">
                    {selectedPayment.deliveryPerson.firstName} {selectedPayment.deliveryPerson.lastName}
                  </p>
                  <p className="text-sm text-gray-500">{selectedPayment.deliveryPerson.phone}</p>
                </div>

                <div>
                  <p className="text-sm text-gray-600">Client</p>
                  <p className="font-bold">
                    {selectedPayment.client.firstName} {selectedPayment.client.lastName}
                  </p>
                  <p className="text-sm text-gray-500">{selectedPayment.client.phone}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Méthode</p>
                    <p className="font-bold">
                      {selectedPayment.paymentMethod === 'CASH' ? '💵 Espèces' :
                       selectedPayment.paymentMethod === 'MOBILE_MONEY' ? '📱 Mobile Money' :
                       selectedPayment.paymentMethod === 'CARD' ? '💳 Carte' :
                       selectedPayment.paymentMethod}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Statut</p>
                    <div>
                      {selectedPayment.status === 'PAID' ? (
                        <span className="badge badge-success">Payé</span>
                      ) : (
                        <span className="badge badge-warning">En attente</span>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-gray-600">Date de paiement</p>
                  <p className="font-bold">
                    {new Date(selectedPayment.paidAt).toLocaleString('fr-FR')}
                  </p>
                </div>
              </div>

              <div className="modal-action">
                <button
                  className="btn"
                  onClick={() => {
                    setShowDetailModal(false)
                    setSelectedPayment(null)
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

