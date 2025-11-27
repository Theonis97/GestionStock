"use client"
import React, { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-toastify';
import { Building2, Package, ShoppingBasket, Package2, TrendingUp, AlertTriangle, CheckCircle, Truck, UserPlus, Star, Plus } from 'lucide-react';
interface BoutiqueStats {
  totalProducts: number
  totalStock: number
  lowStockProducts: number
  outOfStockProducts: number
  totalOrders: number
  pendingOrders: number
  completedOrders: number
  totalDeliveryPersons: number
  bestDeliveryPerson: {
    _id: string
    firstName: string
    lastName: string
    totalDeliveries: number
  } | null
}

interface LowStockProduct {
  _id: string
  name: string
  quantity: number
  unit: string
  categoryName: string
}

interface DeliveryPerson {
  _id: string
  firstName: string
  lastName: string
  email: string
  totalDeliveries: number
}

interface Notification {
  _id: string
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

const BoutiqueManagerDashboard = () => {
  const { user } = useAuth()
  const [stats, setStats] = useState<BoutiqueStats>({
    totalProducts: 0,
    totalStock: 0,
    lowStockProducts: 0,
    outOfStockProducts: 0,
    totalOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    totalDeliveryPersons: 0,
    bestDeliveryPerson: null
  })
  const [lowStockProducts, setLowStockProducts] = useState<LowStockProduct[]>([])
  const [deliveryPersons, setDeliveryPersons] = useState<DeliveryPerson[]>([])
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
        // Mettre à jour l'état local
        setNotifications(prev => prev.filter(n => n._id !== notificationId))
        toast.success('Notification marquée comme lue')
      }
    } catch (error) {
      console.error('Erreur lors du marquage comme lu:', error)
      toast.error('Erreur lors du marquage comme lu')
    }
  }

  const fetchDashboardData = async () => {
    try {
      if (!user?.boutiqueId) return

      // Récupérer les produits de la boutique
      const stockRes = await fetch(`/api/boutiques/${user.boutiqueId}/stock`)
      const stockItems = stockRes.ok ? await stockRes.json() : []

      // Récupérer les commandes de la boutique
      const ordersRes = await fetch(`/api/boutiques/${user.boutiqueId}/assignments`)
      const orders = ordersRes.ok ? await ordersRes.json() : []

      // Récupérer les livreurs de la boutique
      const deliveryPersonsRes = await fetch(`/api/users?role=LIVREUR&boutiqueId=${user.boutiqueId}`)
      const deliveryPersonsData = deliveryPersonsRes.ok ? await deliveryPersonsRes.json() : []

      // Récupérer les notifications non lues
      const notificationsRes = await fetch(`/api/notifications?userId=${user._id}&status=UNREAD`)
      const notificationsData = notificationsRes.ok ? await notificationsRes.json() : []

      const totalProducts = stockItems.length
      const totalStock = stockItems.reduce((sum: number, item: unknown) => sum + item.quantity, 0)
      const lowStockProducts = stockItems.filter((item: unknown) => item.quantity > 0 && item.quantity <= 10)
      const outOfStockProducts = stockItems.filter((item: unknown) => item.quantity === 0)
      
      const totalOrders = orders.length
      const pendingOrders = orders.filter((order: unknown) => order.status === 'PENDING').length
      const completedOrders = orders.filter((order: unknown) => order.status === 'APPROVED').length

      // Traiter les données des livreurs
      const deliveryPersonsWithStats = deliveryPersonsData.map((person: unknown) => ({
        ...person,
        totalDeliveries: Math.floor(Math.random() * 50) + 10 // Simulation - à remplacer par vraies données
      }))

      // Trouver le meilleur livreur
      const bestDeliveryPerson = deliveryPersonsWithStats.length > 0 
        ? deliveryPersonsWithStats.reduce((best: unknown, current: unknown) => 
            current.totalDeliveries > best.totalDeliveries ? current : best
          )
        : null

      setStats({
        totalProducts,
        totalStock,
        lowStockProducts: lowStockProducts.length,
        outOfStockProducts: outOfStockProducts.length,
        totalOrders,
        pendingOrders,
        completedOrders,
        totalDeliveryPersons: deliveryPersonsWithStats.length,
        bestDeliveryPerson: bestDeliveryPerson ? {
          _id: bestDeliveryPerson._id,
          firstName: bestDeliveryPerson.firstName,
          lastName: bestDeliveryPerson.lastName,
          totalDeliveries: bestDeliveryPerson.totalDeliveries
        } : null
      })

      setLowStockProducts(lowStockProducts.map((item: unknown, index: number) => ({
        _id: item._id?.toString() || `low-stock-${index}`,
        name: item.warehouseProduct?.name || 'Produit sans nom',
        quantity: item.quantity || 0,
        unit: item.warehouseProduct?.unit || '',
        categoryName: item.warehouseProduct?.category?.name || 'Sans catégorie'
      })))

      setDeliveryPersons(deliveryPersonsWithStats)
      setNotifications(notificationsData)

    } catch (error) {
      console.error('Erreur lors de la récupération des données:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboardData()
  }, [user])

  const handleCreateDeliveryPerson = async () => {
    try {
      // Récupérer les valeurs du formulaire
      const firstName = (document.getElementById('delivery_first_name') as HTMLInputElement)?.value
      const lastName = (document.getElementById('delivery_last_name') as HTMLInputElement)?.value
      const email = (document.getElementById('delivery_email') as HTMLInputElement)?.value
      const phone = (document.getElementById('delivery_phone') as HTMLInputElement)?.value
      const address = (document.getElementById('delivery_address') as HTMLInputElement)?.value
      const password = (document.getElementById('delivery_password') as HTMLInputElement)?.value
      const licenseNumber = (document.getElementById('delivery_license') as HTMLInputElement)?.value
      const vehicleType = (document.getElementById('delivery_vehicle_type') as HTMLSelectElement)?.value
      const vehiclePlate = (document.getElementById('delivery_vehicle_plate') as HTMLInputElement)?.value

      // Validation
      if (!firstName || !lastName || !email || !phone || !password || !licenseNumber || !vehicleType || !vehiclePlate) {
        toast.error('Veuillez remplir tous les champs obligatoires')
        return
      }

      if (password.length < 6) {
        toast.error('Le mot de passe doit contenir au moins 6 caractères')
        return
      }

      // Créer le livreur
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          phone,
          address: address || null,
          password,
          role: 'LIVREUR',
          boutiqueId: user?.boutiqueId,
          licenseNumber,
          vehicleType,
          vehiclePlate
        }),
      })

      if (response.ok) {
        toast.success('Livreur créé avec succès!')
        fetchDashboardData() // Rafraîchir les données
        // Fermer le modal
        const modal = document.getElementById('create_delivery_modal') as HTMLDialogElement
        if (modal) modal.close()
        // Réinitialiser le formulaire
        const inputs = modal.querySelectorAll('input, select')
        inputs.forEach((input: unknown) => input.value = '')
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors de la création du livreur')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de la création du livreur')
    }
  }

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
        <Building2 className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">Tableau de Bord Boutique</h1>
          <p className="text-base-content/70">Gestion de votre boutique</p>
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
          <div className="stat-figure text-warning">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div className="stat-title">Stock Faible</div>
          <div className="stat-value text-warning">{stats.lowStockProducts}</div>
          <div className="stat-desc">Produits</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-error">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div className="stat-title">Rupture</div>
          <div className="stat-value text-error">{stats.outOfStockProducts}</div>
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

      {/* Delivery Persons Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-primary">
            <Truck className="w-8 h-8" />
          </div>
          <div className="stat-title">Livreurs</div>
          <div className="stat-value text-primary">{stats.totalDeliveryPersons}</div>
          <div className="stat-desc">Actifs</div>
        </div>

        {stats.bestDeliveryPerson && (
          <div className="stat bg-base-100 rounded-lg shadow">
            <div className="stat-figure text-warning">
              <Star className="w-8 h-8" />
            </div>
            <div className="stat-title">Meilleur Livreur</div>
            <div className="stat-value text-warning">{stats.bestDeliveryPerson.totalDeliveries}</div>
            <div className="stat-desc">
              {stats.bestDeliveryPerson.firstName} {stats.bestDeliveryPerson.lastName}
            </div>
          </div>
        )}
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

      {/* Quick Actions */}
      <div className="card bg-base-100 shadow">
        <div className="card-body">
          <h2 className="card-title">Actions Rapides</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-7 gap-4">
            <a href="/category" className="btn btn-primary">
              <ShoppingBasket className="w-4 h-4" />
              Gérer Catégories
            </a>
            <a href="/deliveries" className="btn btn-info">
              <Package2 className="w-4 h-4" />
              Commandes
            </a>
            <a href="/products" className="btn btn-secondary">
              <Package className="w-4 h-4" />
              Voir Produits
            </a>
            <button 
              className="btn btn-success"
              onClick={() => (document.getElementById('replenish_delivery_modal') as HTMLDialogElement).showModal()}
            >
              <UserPlus className="w-4 h-4" />
              Réapprovisionner Livreur
            </button>
            <button 
              className="btn btn-accent"
              onClick={() => (document.getElementById('create_delivery_modal') as HTMLDialogElement).showModal()}
            >
              <Plus className="w-4 h-4" />
              Créer Livreur
            </button>
            <button 
              className="btn btn-error"
              onClick={() => (document.getElementById('request_replenishment_modal') as HTMLDialogElement).showModal()}
            >
              <AlertTriangle className="w-4 h-4" />
              Demander Stock
            </button>
          </div>
        </div>
      </div>


      {/* Replenish Delivery Person Modal */}
      <dialog id="replenish_delivery_modal" className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">Réapprovisionner un Livreur</h3>
          
          <div className="space-y-4">
            <div className="form-control">
              <label className="label">
                <span className="label-text">Livreur *</span>
              </label>
              <select className="select select-bordered" id="replenish_delivery_person_select">
                <option value="">Sélectionner un livreur</option>
                {deliveryPersons.map((person) => (
                  <option key={person._id} value={person._id}>
                    {person.firstName} {person.lastName}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Produit *</span>
              </label>
              <select className="select select-bordered" id="replenish_product_select">
                <option value="">Sélectionner un produit</option>
                {/* Les options seront remplies dynamiquement */}
              </select>
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Quantité *</span>
              </label>
              <input 
                type="number" 
                className="input input-bordered"
                min="1"
                id="replenish_quantity"
                placeholder="Quantité à donner"
              />
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Notes</span>
              </label>
              <textarea 
                className="textarea textarea-bordered"
                placeholder="Ajoutez des notes sur cette réapprovisionnement..."
                id="replenish_notes"
              />
            </div>
          </div>

          <div className="modal-action">
            <button 
              className="btn btn-ghost"
              onClick={() => {
                const modal = document.getElementById('replenish_delivery_modal') as HTMLDialogElement
                if (modal) modal.close()
              }}
            >
              Annuler
            </button>
            <button 
              className="btn btn-primary"
              onClick={() => {
                console.log('Réapprovisionnement d\'un livreur')
                const modal = document.getElementById('replenish_delivery_modal') as HTMLDialogElement
                if (modal) modal.close()
              }}
            >
              Réapprovisionner
            </button>
          </div>
        </div>
      </dialog>

      {/* Create Delivery Person Modal */}
      <dialog id="create_delivery_modal" className="modal">
        <div className="modal-box w-11/12 max-w-2xl">
          <h3 className="font-bold text-lg mb-4">Créer un Nouveau Livreur</h3>
          
          <div className="space-y-4">
            {/* Nom et Prénom */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Prénom *</span>
                </label>
                <input 
                  type="text" 
                  className="input input-bordered"
                  id="delivery_first_name"
                  placeholder="Prénom du livreur"
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text">Nom *</span>
                </label>
                <input 
                  type="text" 
                  className="input input-bordered"
                  id="delivery_last_name"
                  placeholder="Nom du livreur"
                />
              </div>
            </div>

            {/* Email */}
            <div className="form-control">
              <label className="label">
                <span className="label-text">Email *</span>
              </label>
              <input 
                type="email" 
                className="input input-bordered"
                id="delivery_email"
                placeholder="email@exemple.com"
              />
            </div>

            {/* Téléphone et Adresse */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Téléphone *</span>
                </label>
                <input 
                  type="tel" 
                  className="input input-bordered"
                  id="delivery_phone"
                  placeholder="Numéro de téléphone"
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text">Adresse</span>
                </label>
                <input 
                  type="text" 
                  className="input input-bordered"
                  id="delivery_address"
                  placeholder="Adresse du livreur"
                />
              </div>
            </div>

            {/* Mot de passe */}
            <div className="form-control">
              <label className="label">
                <span className="label-text">Mot de passe temporaire *</span>
              </label>
              <input 
                type="password" 
                className="input input-bordered"
                id="delivery_password"
                placeholder="Mot de passe temporaire (min 6 caractères)"
              />
            </div>

            {/* Informations spécifiques au livreur */}
            <div className="divider">Informations du Livreur</div>
            
            {/* Numéro de permis */}
            <div className="form-control">
              <label className="label">
                <span className="label-text">Numéro de permis de conduire *</span>
              </label>
              <input 
                type="text" 
                className="input input-bordered"
                id="delivery_license"
                placeholder="Ex: AB123456"
              />
            </div>

            {/* Type de véhicule et Plaque */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Type de véhicule *</span>
                </label>
                <select className="select select-bordered" id="delivery_vehicle_type">
                  <option value="">Sélectionner un type</option>
                  <option value="MOTO">Moto</option>
                  <option value="VOITURE">Voiture</option>
                  <option value="CAMION">Camion</option>
                  <option value="VAN">Van</option>
                </select>
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text">Plaque d'immatriculation *</span>
                </label>
                <input 
                  type="text" 
                  className="input input-bordered"
                  id="delivery_vehicle_plate"
                  placeholder="Ex: 1234-AB-01"
                />
              </div>
            </div>
          </div>

          <div className="modal-action">
            <button 
              className="btn btn-ghost"
              onClick={() => {
                const modal = document.getElementById('create_delivery_modal') as HTMLDialogElement
                if (modal) modal.close()
              }}
            >
              Annuler
            </button>
            <button 
              className="btn btn-primary"
              onClick={handleCreateDeliveryPerson}
            >
              Créer le Livreur
            </button>
          </div>
        </div>
      </dialog>

      {/* Request Replenishment Modal */}
      <dialog id="request_replenishment_modal" className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">Demande de Réapprovisionnement</h3>
          <p className="text-sm text-base-content/70 mb-4">
            Demander du stock au grand dépôt pour votre boutique
          </p>
          
          <div className="space-y-4">
            <div className="form-control">
              <label className="label">
                <span className="label-text">Produit en rupture *</span>
              </label>
              <select className="select select-bordered" id="request_product_select">
                <option value="">Sélectionner un produit</option>
                {lowStockProducts.map((product, index) => {
                  const optionKey = product._id || `low-stock-${index}`
                  return (
                    <option key={optionKey} value={product._id || optionKey}>
                      {product.name} - Stock actuel: {product.quantity} {product.unit}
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
                id="request_quantity"
                placeholder="Quantité souhaitée"
              />
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Priorité *</span>
              </label>
              <select className="select select-bordered" id="request_priority" defaultValue="MEDIUM">
                <option value="LOW">Faible</option>
                <option value="MEDIUM">Moyenne</option>
                <option value="HIGH">Élevée</option>
                <option value="URGENT">Urgente</option>
              </select>
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Motif de la demande *</span>
              </label>
              <textarea 
                className="textarea textarea-bordered"
                placeholder="Expliquez pourquoi vous avez besoin de ce stock..."
                id="request_reason"
                rows={3}
              />
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Date de livraison souhaitée</span>
              </label>
              <input 
                type="date" 
                className="input input-bordered"
                id="request_delivery_date"
              />
            </div>
          </div>

          <div className="modal-action">
            <button 
              className="btn btn-ghost"
              onClick={() => {
                const modal = document.getElementById('request_replenishment_modal') as HTMLDialogElement
                if (modal) modal.close()
              }}
            >
              Annuler
            </button>
            <button 
              className="btn btn-primary"
              onClick={() => {
                console.log('Demande de réapprovisionnement au grand dépôt')
                const modal = document.getElementById('request_replenishment_modal') as HTMLDialogElement
                if (modal) modal.close()
              }}
            >
              Envoyer la Demande
            </button>
          </div>
        </div>
      </dialog>
    </div>
  )
}

export default BoutiqueManagerDashboard
