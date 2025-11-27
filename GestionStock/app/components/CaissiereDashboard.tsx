"use client"
import React, { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext';
import { CreditCard, Package, ShoppingBasket, Package2, TrendingUp, AlertTriangle, CheckCircle, DollarSign, MessageSquare, Phone } from 'lucide-react';
interface CaissiereStats {
  totalProducts: number
  totalStock: number
  lowStockProducts: number
  outOfStockProducts: number
  totalOrders: number
  pendingOrders: number
  completedOrders: number
  totalSales: number
  whatsappOrders: number
  pendingWhatsappOrders: number
  completedWhatsappOrders: number
}

interface LowStockProduct {
  _id: string
  name: string
  quantity: number
  unit: string
  categoryName: string
}

interface WhatsAppOrder {
  _id: string
  clientPhone: string
  boutiquePhone: string
  items: Array<{
    productName: string
    quantity: number
    unitPrice: number
    totalPrice: number
  }>
  deliveryAddress: string
  source: string
  status: string
  totalAmount: number
  createdAt: string
}

interface StockItem {
  _id: string
  quantity: number
  warehouseProduct: {
    name: string
    unit: string
    price: number
    category?: {
      name: string
    }
  }
}

interface OrderItem {
  _id: string
  status: string
}

const CaissiereDashboard = () => {
  const { user } = useAuth()
  const [stats, setStats] = useState<CaissiereStats>({
    totalProducts: 0,
    totalStock: 0,
    lowStockProducts: 0,
    outOfStockProducts: 0,
    totalOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    totalSales: 0,
    whatsappOrders: 0,
    pendingWhatsappOrders: 0,
    completedWhatsappOrders: 0
  })
  const [lowStockProducts, setLowStockProducts] = useState<LowStockProduct[]>([])
  const [whatsappOrders, setWhatsappOrders] = useState<WhatsAppOrder[]>([])
  const [loading, setLoading] = useState(true)

  const fetchDashboardData = async () => {
    try {
      if (!user?.boutiqueId) return

      // Récupérer les produits de la boutique
      const stockRes = await fetch(`/api/boutiques/${user.boutiqueId}/stock`)
      const stockItems: StockItem[] = stockRes.ok ? await stockRes.json() : []

      // Récupérer les commandes de la boutique
      const ordersRes = await fetch(`/api/boutiques/${user.boutiqueId}/assignments`)
      const orders: OrderItem[] = ordersRes.ok ? await ordersRes.json() : []

      // Récupérer les commandes WhatsApp pour cette boutique
      let whatsappOrdersData: WhatsAppOrder[] = []
      try {
        const whatsappRes = await fetch('/api/orders?source=WHATSAPP')
        if (whatsappRes.ok) {
          const whatsappData = await whatsappRes.json()
          // Filtrer les commandes WhatsApp pour cette boutique
          whatsappOrdersData = (whatsappData.data || []).filter((order: WhatsAppOrder) => 
            order.boutiquePhone === user.boutiqueId || 
            order.boutiquePhone === user.boutiqueId
          )
        }
      } catch (whatsappError) {
        console.log('Aucune commande WhatsApp trouvée ou erreur:', whatsappError)
      }

      const totalProducts = stockItems.length
      const totalStock = stockItems.reduce((sum: number, item: StockItem) => sum + item.quantity, 0)
      const lowStockProducts = stockItems.filter((item: StockItem) => item.quantity > 0 && item.quantity <= 10)
      const outOfStockProducts = stockItems.filter((item: StockItem) => item.quantity === 0)
      
      const totalOrders = orders.length
      const pendingOrders = orders.filter((order: OrderItem) => order.status === 'PENDING').length
      const completedOrders = orders.filter((order: OrderItem) => order.status === 'APPROVED').length

      // Statistiques WhatsApp
      const whatsappOrders = whatsappOrdersData.length
      const pendingWhatsappOrders = whatsappOrdersData.filter((order: WhatsAppOrder) => order.status === 'pending').length
      const completedWhatsappOrders = whatsappOrdersData.filter((order: WhatsAppOrder) => order.status === 'completed').length

      // Calculer la valeur totale du stock
      const totalSales = stockItems.reduce((sum: number, item: StockItem) => 
        sum + (item.quantity * (item.warehouseProduct.price || 0)), 0)

      setStats({
        totalProducts,
        totalStock,
        lowStockProducts: lowStockProducts.length,
        outOfStockProducts: outOfStockProducts.length,
        totalOrders,
        pendingOrders,
        completedOrders,
        totalSales,
        whatsappOrders,
        pendingWhatsappOrders,
        completedWhatsappOrders
      })

      setLowStockProducts(lowStockProducts.map((item: StockItem) => ({
        _id: item._id,
        name: item.warehouseProduct.name,
        quantity: item.quantity,
        unit: item.warehouseProduct.unit,
        categoryName: item.warehouseProduct.category?.name || 'Sans catégorie'
      })))

      setWhatsappOrders(whatsappOrdersData)

    } catch (error) {
      console.error('Erreur lors de la récupération des données:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboardData()
    
    // Actualiser toutes les 30 secondes pour les nouvelles commandes WhatsApp
    const interval = setInterval(fetchDashboardData, 30000)
    return () => clearInterval(interval)
  }, [user])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="loading loading-spinner loading-lg"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <CreditCard className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">Tableau de Bord Caissière</h1>
          <p className="text-base-content/70">Gestion des ventes et transactions</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-primary">
            <Package className="w-8 h-8" />
          </div>
          <div className="stat-title">Produits</div>
          <div className="stat-value text-primary">{stats.totalProducts}</div>
          <div className="stat-desc">En stock</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-info">
            <TrendingUp className="w-8 h-8" />
          </div>
          <div className="stat-title">Stock Total</div>
          <div className="stat-value text-info">{stats.totalStock}</div>
          <div className="stat-desc">Unités</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-success">
            <DollarSign className="w-8 h-8" />
          </div>
          <div className="stat-title">Valeur Stock</div>
          <div className="stat-value text-success">{stats.totalSales.toLocaleString()}</div>
          <div className="stat-desc">FCFA</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-warning">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div className="stat-title">Stock Faible</div>
          <div className="stat-value text-warning">{stats.lowStockProducts}</div>
          <div className="stat-desc">Produits</div>
        </div>
      </div>

      {/* Orders Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-warning">
            <Package2 className="w-8 h-8" />
          </div>
          <div className="stat-title">Commandes en Attente</div>
          <div className="stat-value text-warning">{stats.pendingOrders}</div>
          <div className="stat-desc">À traiter</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-success">
            <CheckCircle className="w-8 h-8" />
          </div>
          <div className="stat-title">Commandes Terminées</div>
          <div className="stat-value text-success">{stats.completedOrders}</div>
          <div className="stat-desc">Cette période</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-info">
            <Package2 className="w-8 h-8" />
          </div>
          <div className="stat-title">Total Commandes</div>
          <div className="stat-value text-info">{stats.totalOrders}</div>
          <div className="stat-desc">Toutes périodes</div>
        </div>
      </div>

      {/* WhatsApp Orders Stats */}
      <div className="card bg-gradient-to-r from-green-50 to-green-100 border-green-200 shadow">
        <div className="card-body">
          <div className="flex items-center gap-3 mb-4">
            <MessageSquare className="w-6 h-6 text-green-600" />
            <h2 className="card-title text-green-800">📱 Commandes WhatsApp</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="stat bg-white rounded-lg shadow-sm">
              <div className="stat-figure text-green-600">
                <MessageSquare className="w-6 h-6" />
              </div>
              <div className="stat-title text-sm">Total WhatsApp</div>
              <div className="stat-value text-green-600 text-xl">{stats.whatsappOrders}</div>
              <div className="stat-desc text-xs">Commandes reçues</div>
            </div>

            <div className="stat bg-white rounded-lg shadow-sm">
              <div className="stat-figure text-orange-600">
                <Phone className="w-6 h-6" />
              </div>
              <div className="stat-title text-sm">En Attente</div>
              <div className="stat-value text-orange-600 text-xl">{stats.pendingWhatsappOrders}</div>
              <div className="stat-desc text-xs">À traiter</div>
            </div>

            <div className="stat bg-white rounded-lg shadow-sm">
              <div className="stat-figure text-green-600">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div className="stat-title text-sm">Terminées</div>
              <div className="stat-value text-green-600 text-xl">{stats.completedWhatsappOrders}</div>
              <div className="stat-desc text-xs">Livrées</div>
            </div>
          </div>
        </div>
      </div>

      {/* Low Stock Alert */}
      {lowStockProducts.length > 0 && (
        <div className="card bg-warning/10 border-warning shadow">
          <div className="card-body">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="w-6 h-6 text-warning" />
              <h2 className="card-title text-warning">Alertes Stock Faible</h2>
            </div>
            <div className="space-y-3">
              {lowStockProducts.map((product) => (
                <div key={product._id} className="flex items-center justify-between p-3 bg-base-100 rounded-lg">
                  <div>
                    <p className="font-medium">{product.name}</p>
                    <p className="text-sm text-base-content/70">{product.categoryName}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-warning font-bold">{product.quantity} {product.unit}</p>
                    <p className="text-xs text-base-content/70">Stock faible</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Recent WhatsApp Orders */}
      {whatsappOrders.length > 0 && (
        <div className="card bg-gradient-to-r from-green-50 to-green-100 border-green-200 shadow">
          <div className="card-body">
            <div className="flex items-center gap-3 mb-4">
              <MessageSquare className="w-6 h-6 text-green-600" />
              <h2 className="card-title text-green-800">📱 Commandes WhatsApp Récentes</h2>
            </div>
            <div className="space-y-3">
              {whatsappOrders.slice(0, 5).map((order) => (
                <div key={order._id} className="flex items-center justify-between p-3 bg-white rounded-lg shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                      <Phone className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{order.clientPhone}</p>
                      <p className="text-sm text-gray-600">{order.deliveryAddress}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(order.createdAt).toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-600">
                      {new Intl.NumberFormat('fr-FR').format(order.totalAmount)} FCFA
                    </p>
                    <span className={`badge badge-sm ${
                      order.status === 'pending' ? 'badge-warning' :
                      order.status === 'completed' ? 'badge-success' :
                      'badge-neutral'
                    }`}>
                      {order.status === 'pending' ? 'En attente' :
                       order.status === 'completed' ? 'Terminée' :
                       order.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            {whatsappOrders.length > 5 && (
              <div className="mt-4 text-center">
                <a href="/whatsapp-orders" className="btn btn-sm btn-outline btn-green">
                  Voir toutes les commandes WhatsApp ({whatsappOrders.length})
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="card bg-base-100 shadow">
        <div className="card-body">
          <h2 className="card-title">Actions Rapides</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <a href="/category" className="btn btn-primary">
              <ShoppingBasket className="w-4 h-4" />
              Gérer Catégories
            </a>
            <a href="/deliveries" className="btn btn-info">
              <Package2 className="w-4 h-4" />
              Commandes
            </a>
            <a href="/whatsapp-orders" className="btn btn-success">
              <MessageSquare className="w-4 h-4" />
              📱 WhatsApp
            </a>
            <a href="/products" className="btn btn-secondary">
              <Package className="w-4 h-4" />
              Voir Produits
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CaissiereDashboard
