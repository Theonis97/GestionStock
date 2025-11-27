"use client"
import React, { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext';
import { Package, Package2, ShoppingBasket, TrendingDown, AlertTriangle, CheckCircle, UserPlus, Users, BarChart3, Truck } from 'lucide-react';
interface StockStats {
  totalBoutiques: number
  totalUsers: number
  totalProducts: number
  totalAssignments: number
  pendingAssignments: number
  activeBoutiques: number
  lowStockProducts: number
  outOfStockProducts: number
  totalCategories: number
  totalDeliveryPersons: number
  deliveryPersonAssignments: number
}

interface LowStockProduct {
  id: string
  name: string
  quantity: number
  unit: string
  categoryName: string
}

interface DeliveryPersonAssignment {
  id: string
  quantity: number
  status: string
  createdAt: string
  warehouseProduct: {
    name: string
    unit: string
  }
  deliveryPerson: {
    firstName: string
    lastName: string
    boutique: {
      name: string
    }
  }
}

interface Activity {
  id: string
  type: string
  description: string
  createdAt: string
  userEmail: string
  boutiqueName: string
  action: string
}

interface Notification {
  id: string
  type: string
  title: string
  message: string
  status: string
  createdAt: string
  sender?: {
    firstName: string
    lastName: string
    role: string
  }
}

const StockManagerDashboard = () => {
  const { user } = useAuth()
  const email = user?.email as string
  const [stats, setStats] = useState<StockStats>({
    totalBoutiques: 0,
    totalUsers: 0,
    totalProducts: 0,
    totalAssignments: 0,
    pendingAssignments: 0,
    activeBoutiques: 0,
    lowStockProducts: 0,
    outOfStockProducts: 0,
    totalCategories: 0,
    totalDeliveryPersons: 0,
    deliveryPersonAssignments: 0
  })
  const [lowStockProducts, setLowStockProducts] = useState<LowStockProduct[]>([])
  const [deliveryPersonAssignments, setDeliveryPersonAssignments] = useState<DeliveryPersonAssignment[]>([])
  const [activities, setActivities] = useState<Activity[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  const markAsRead = async (notificationId: string) => {
    try {
      const response = await fetch(`/api/notifications/${notificationId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'READ' })
      })

      if (response.ok) {
        setNotifications(prev => prev.filter(n => n._id !== notificationId))
      }
    } catch (error) {
      console.error('Erreur lors du marquage comme lu:', error)
    }
  }

  const fetchDashboardData = async () => {
    try {
      if (!email) return

      const token = localStorage.getItem('auth_token')
      const headers = {
        ...(token && { 'Authorization': `Bearer ${token}` }),
      }

      const [boutiquesRes, usersRes, productsRes, assignmentsRes, deliveryPersonsRes, deliveryAssignmentsRes, categoriesRes, activitiesRes, notificationsRes] = await Promise.all([
        fetch('/api/boutiques', { headers }),
        fetch('/api/users', { headers }),
        fetch('/api/warehouse/products', { headers }),
        fetch('/api/warehouse/assignments', { headers }),
        fetch('/api/users?role=LIVREUR', { headers }),
        fetch('/api/warehouse/assignments?deliveryPerson=true', { headers }),
        fetch(`/api/categories?email=${email}`, { headers }),
        fetch('/api/activities?role=GESTIONNAIRE_STOCK', { headers }),
        fetch(`/api/notifications?userId=${user?._id}&status=UNREAD`, { headers })
      ])

      const boutiques = boutiquesRes.ok ? await boutiquesRes.json() : []
      const users = usersRes.ok ? await usersRes.json() : []
      const products = productsRes.ok ? await productsRes.json() : []
      const assignments = assignmentsRes.ok ? await assignmentsRes.json() : []
      const deliveryPersons = deliveryPersonsRes.ok ? await deliveryPersonsRes.json() : []
      const deliveryAssignments = deliveryAssignmentsRes.ok ? await deliveryAssignmentsRes.json() : []
      const categories = categoriesRes.ok ? await categoriesRes.json() : []
      const activitiesData = activitiesRes.ok ? await activitiesRes.json() : { activities: [] }
      const notifications = notificationsRes.ok ? await notificationsRes.json() : []

      const lowStock = products.filter((p: unknown) => p.currentStock > 0 && p.currentStock <= 10)
      const outOfStock = products.filter((p: unknown) => p.currentStock === 0)

      setStats({
        totalBoutiques: boutiques.length,
        totalUsers: users.length,
        totalProducts: products.length,
        totalAssignments: assignments.length,
        pendingAssignments: assignments.filter((a: unknown) => a.status === 'PENDING').length,
        activeBoutiques: boutiques.filter((b: unknown) => b.isActive).length,
        lowStockProducts: lowStock.length,
        outOfStockProducts: outOfStock.length,
        totalCategories: categories.length,
        totalDeliveryPersons: deliveryPersons.length,
        deliveryPersonAssignments: deliveryAssignments.length
      })

      setLowStockProducts(lowStock)
      setDeliveryPersonAssignments(deliveryAssignments.slice(0, 5))
      setActivities(activitiesData.activities || [])
      setNotifications(notifications)

    } catch (error) {
      console.error('Erreur lors du chargement des données:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboardData()
  }, [email])

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-3 bg-primary rounded-lg">
          <BarChart3 className="w-8 h-8 text-primary-content" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Tableau de Bord Gestionnaire</h1>
          <p className="text-base-content/70">Gestion du stock et des produits</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-primary">
            <Package className="w-8 h-8" />
          </div>
          <div className="stat-title">Boutiques</div>
          <div className="stat-value text-primary">{stats.totalBoutiques}</div>
          <div className="stat-desc">{stats.activeBoutiques} actives</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-secondary">
            <CheckCircle className="w-8 h-8" />
          </div>
          <div className="stat-title">Utilisateurs</div>
          <div className="stat-value text-secondary">{stats.totalUsers}</div>
          <div className="stat-desc">Tous rôles confondus</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-accent">
            <Package className="w-8 h-8" />
          </div>
          <div className="stat-title">Produits</div>
          <div className="stat-value text-accent">{stats.totalProducts}</div>
          <div className="stat-desc">En stock</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-info">
            <Package className="w-8 h-8" />
          </div>
          <div className="stat-title">Produits Affectés</div>
          <div className="stat-value text-info">{stats.totalAssignments}</div>
          <div className="stat-desc">{stats.pendingAssignments} en attente</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-warning">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div className="stat-title">Affectations en Attente</div>
          <div className="stat-value text-warning">{stats.pendingAssignments}</div>
          <div className="stat-desc">Nécessitent validation</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-success">
            <CheckCircle className="w-8 h-8" />
          </div>
          <div className="stat-title">Boutiques Actives</div>
          <div className="stat-value text-success">{stats.activeBoutiques}</div>
          <div className="stat-desc">Sur {stats.totalBoutiques} total</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-warning">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div className="stat-title">Stock Faible</div>
          <div className="stat-value text-warning">{stats.lowStockProducts}</div>
          <div className="stat-desc">≤ 5 unités</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-error">
            <TrendingDown className="w-8 h-8" />
          </div>
          <div className="stat-title">Rupture de Stock</div>
          <div className="stat-value text-error">{stats.outOfStockProducts}</div>
          <div className="stat-desc">À réapprovisionner</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-info">
            <ShoppingBasket className="w-8 h-8" />
          </div>
          <div className="stat-title">Catégories</div>
          <div className="stat-value text-info">{stats.totalCategories}</div>
          <div className="stat-desc">Types de produits</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-info">
            <Truck className="w-8 h-8" />
          </div>
          <div className="stat-title">Livreurs</div>
          <div className="stat-value text-info">{stats.totalDeliveryPersons}</div>
          <div className="stat-desc">Actifs</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-warning">
            <Package className="w-8 h-8" />
          </div>
          <div className="stat-title">Produits aux Livreurs</div>
          <div className="stat-value text-warning">{stats.deliveryPersonAssignments}</div>
          <div className="stat-desc">Affectations</div>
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

      {/* Quick Actions */}
      <div className="card bg-base-100 shadow">
        <div className="card-body">
          <h2 className="card-title">Actions Rapides</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            <a href="/new-product" className="btn btn-primary">
              <Package className="w-4 h-4" />
              Nouveau Produit
            </a>
            <a href="/category" className="btn btn-secondary">
              <ShoppingBasket className="w-4 h-4" />
              Gérer Catégories
            </a>
            <a href="/deliveries" className="btn btn-info">
              <Package2 className="w-4 h-4" />
              Commandes
            </a>
            <button 
              className="btn btn-accent"
              onClick={() => (document.getElementById('my_modal_stock') as HTMLDialogElement).showModal()}
            >
              <TrendingDown className="w-4 h-4" />
              Alimenter Stock
            </button>
            <a href="/users/new?role=LIVREUR" className="btn btn-success">
              <UserPlus className="w-4 h-4" />
              Créer Livreur
            </a>
            <a href="/users/new?role=GESTIONNAIRE_BOUTIQUE" className="btn btn-warning">
              <Users className="w-4 h-4" />
              Créer Gestionnaire
            </a>
          </div>
        </div>
      </div>

      {/* User Management Section */}
      <div className="card bg-base-100 shadow">
        <div className="card-body">
          <h2 className="card-title">Gestion des Utilisateurs</h2>
          <p className="text-base-content/70 mb-4">
            En tant que gestionnaire de stock, vous pouvez créer des livreurs et des gestionnaires de boutique.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <a href="/users/new?role=LIVREUR" className="btn btn-success btn-lg">
              <UserPlus className="w-5 h-5" />
              Créer un Livreur
            </a>
            <a href="/users/new?role=GESTIONNAIRE_BOUTIQUE" className="btn btn-warning btn-lg">
              <Users className="w-5 h-5" />
              Créer un Gestionnaire de Boutique
            </a>
          </div>
          <div className="mt-4 p-4 bg-info/10 rounded-lg">
            <h3 className="font-semibold text-info mb-2">Rôles que vous pouvez créer :</h3>
            <ul className="text-sm text-base-content/70 space-y-1">
              <li>• <strong>LIVREUR</strong> : Pour la livraison des commandes</li>
              <li>• <strong>GESTIONNAIRE_BOUTIQUE</strong> : Pour gérer une boutique spécifique</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Delivery Person Assignments */}
      {deliveryPersonAssignments.length > 0 && (
        <div className="card bg-base-100 shadow">
          <div className="card-body">
            <h2 className="card-title">Produits Donnés aux Livreurs</h2>
            <div className="space-y-3">
              {deliveryPersonAssignments
                .filter(assignment => assignment.deliveryPerson) // Filtrer seulement les affectations aux livreurs
                .map((assignment) => (
                <div key={assignment._id} className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
                  <div>
                    <p className="font-medium">{assignment.warehouseProduct.name}</p>
                    <p className="text-sm text-base-content/70">
                      {assignment.deliveryPerson?.firstName} {assignment.deliveryPerson?.lastName} - {assignment.deliveryPerson?.boutique?.name}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{assignment.quantity} {assignment.warehouseProduct.unit}</p>
                    <p className="text-xs text-base-content/70">
                      {new Date(assignment.createdAt).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Notifications/Alertes */}
      {notifications.length > 0 && (
        <div className="card bg-warning/10 border-warning shadow">
          <div className="card-body">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-6 h-6 text-warning" />
                <h2 className="card-title text-warning">Alertes Récentes</h2>
                <span className="badge badge-warning">{notifications.length}</span>
              </div>
              <button 
                className="btn btn-sm btn-warning"
                onClick={() => setNotifications([])}
              >
                Tout marquer comme lu
              </button>
            </div>
            <div className="space-y-3">
              {notifications.slice(0, 3).map((notification) => (
                <div key={notification._id} className="flex items-center justify-between p-3 bg-base-100 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-warning rounded-full"></div>
                    <div>
                      <p className="font-medium">{notification.title}</p>
                      <p className="text-sm text-base-content/70">{notification.message}</p>
                      <p className="text-xs text-base-content/50">
                        {new Date(notification.createdAt).toLocaleString('fr-FR')}
                      </p>
                    </div>
                  </div>
                  <button 
                    className="btn btn-xs btn-ghost"
                    onClick={() => markAsRead(notification._id)}
                  >
                    Marquer comme lu
                  </button>
                </div>
              ))}
              {notifications.length > 3 && (
                <div className="text-center">
                  <p className="text-sm text-base-content/70">
                    +{notifications.length - 3} autre(s) alerte(s)
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Activités Récentes */}
      {activities.length > 0 && (
        <div className="card bg-base-100 shadow">
          <div className="card-body">
            <h2 className="card-title">Activités Récentes</h2>
            <div className="space-y-3">
              {activities.slice(0, 10).map((activity) => (
                <div key={activity._id} className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      {activity.type === 'USER_CREATED' && <Users className="w-4 h-4 text-primary" />}
                      {activity.type === 'ORDER_ASSIGNED' && <CheckCircle className="w-4 h-4 text-success" />}
                      {activity.type === 'DELIVERY_REPLENISHED' && <Truck className="w-4 h-4 text-info" />}
                    </div>
                    <div>
                      <p className="font-medium">{activity.action}</p>
                      <p className="text-sm text-base-content/70">{activity.description}</p>
                      {activity.boutiqueName && (
                        <p className="text-xs text-base-content/50">Boutique: {activity.boutiqueName}</p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-base-content/70">
                      {new Date(activity.createdAt).toLocaleDateString('fr-FR')}
                    </p>
                    <p className="text-xs text-base-content/50">
                      {new Date(activity.createdAt).toLocaleTimeString('fr-FR')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default StockManagerDashboard
