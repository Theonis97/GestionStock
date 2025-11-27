'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { MessageSquare, Package, User, Calendar, DollarSign } from 'lucide-react'
import { toast } from 'react-toastify'

interface WhatsAppOrder {
  _id: string
  orderNumber: string
  status: string
  totalAmount: number
  client: {
    _id: string
    firstName: string
    lastName: string
    phone: string
  }
  boutique: {
    _id: string
    name: string
    boutiquePhone: string
  }
  items: Array<{
    warehouseProductId: string
    quantity: number
    unitPrice: number
    totalPrice: number
  }>
  createdAt: string
  whatsappMessageId?: string
}

const WhatsAppOrdersPage = () => {
  const { authenticatedFetch } = useAuth()
  const [orders, setOrders] = useState<WhatsAppOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    fetchOrders()
  }, [filter])

  const fetchOrders = async () => {
    try {
      setLoading(true)
      const response = await authenticatedFetch('/api/orders?source=WHATSAPP')
      
      if (response.ok) {
        const data = await response.json()
        setOrders(data.orders || [])
      } else {
        toast.error('Erreur lors du chargement des commandes WhatsApp')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors du chargement des commandes')
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'REQUESTED': return 'badge-warning'
      case 'CONFIRMED': return 'badge-info'
      case 'PREPARING': return 'badge-primary'
      case 'READY': return 'badge-success'
      case 'DELIVERED': return 'badge-success'
      case 'CANCELLED': return 'badge-error'
      default: return 'badge-neutral'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'REQUESTED': return 'Demandée'
      case 'CONFIRMED': return 'Confirmée'
      case 'PREPARING': return 'En préparation'
      case 'READY': return 'Prête'
      case 'DELIVERED': return 'Livrée'
      case 'CANCELLED': return 'Annulée'
      default: return status
    }
  }

  const filteredOrders = filter === 'all' 
    ? orders 
    : orders.filter(order => order.status === filter)

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <MessageSquare className="w-8 h-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900">Commandes WhatsApp</h1>
        </div>
        
        <div className="stats shadow">
          <div className="stat">
            <div className="stat-title">Total</div>
            <div className="stat-value text-primary">{orders.length}</div>
          </div>
          <div className="stat">
            <div className="stat-title">En attente</div>
            <div className="stat-value text-warning">
              {orders.filter(o => o.status === 'REQUESTED').length}
            </div>
          </div>
        </div>
      </div>

      {/* Filtres */}
      <div className="flex gap-2 mb-6">
        <button
          className={`btn ${filter === 'all' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setFilter('all')}
        >
          Toutes
        </button>
        <button
          className={`btn ${filter === 'REQUESTED' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setFilter('REQUESTED')}
        >
          Demandées
        </button>
        <button
          className={`btn ${filter === 'CONFIRMED' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setFilter('CONFIRMED')}
        >
          Confirmées
        </button>
        <button
          className={`btn ${filter === 'DELIVERED' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setFilter('DELIVERED')}
        >
          Livrées
        </button>
      </div>

      {/* Liste des commandes */}
      <div className="grid gap-4">
        {filteredOrders.length === 0 ? (
          <div className="text-center py-12">
            <MessageSquare className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Aucune commande WhatsApp
            </h3>
            <p className="text-gray-500">
              Les commandes reçues via WhatsApp apparaîtront ici
            </p>
          </div>
        ) : (
          filteredOrders.map((order) => (
            <div key={order._id} className="card bg-white shadow-lg">
              <div className="card-body">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold">{order.orderNumber}</h3>
                      <span className={`badge ${getStatusColor(order.status)}`}>
                        {getStatusText(order.status)}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-500" />
                        <div>
                          <p className="text-sm text-gray-500">Client</p>
                          <p className="font-medium">
                            {order.client.firstName} {order.client.lastName}
                          </p>
                          <p className="text-sm text-gray-600">{order.client.phone}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-gray-500" />
                        <div>
                          <p className="text-sm text-gray-500">Boutique</p>
                          <p className="font-medium">{order.boutique.name}</p>
                          <p className="text-sm text-gray-600">{order.boutique.boutiquePhone}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-gray-500" />
                        <div>
                          <p className="text-sm text-gray-500">Montant</p>
                          <p className="font-medium text-lg">
                            {new Intl.NumberFormat('fr-FR').format(order.totalAmount)} FCFA
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Articles */}
                    <div className="mb-4">
                      <h4 className="font-medium mb-2">Articles commandés :</h4>
                      <div className="space-y-1">
                        {order.items.map((item, index) => (
                          <div key={index} className="flex justify-between text-sm">
                            <span>Article {index + 1}</span>
                            <span>{item.quantity} × {new Intl.NumberFormat('fr-FR').format(item.unitPrice)} FCFA</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <Calendar className="w-4 h-4" />
                      <span>
                        Créée le {new Date(order.createdAt).toLocaleDateString('fr-FR', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                      {order.whatsappMessageId && (
                        <span className="badge badge-outline badge-sm">
                          Message ID: {order.whatsappMessageId}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default WhatsAppOrdersPage
