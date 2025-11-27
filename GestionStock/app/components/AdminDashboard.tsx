"use client"
import React, { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext';
import { Building2, Users, Package, HandHeart, TrendingUp, AlertTriangle, CheckCircle, Truck, DollarSign, Calendar, BarChart3, PieChart } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart as RePieChart, Pie, Cell, LineChart, Line } from 'recharts';
interface DashboardStats {
  totalBoutiques: number
  totalUsers: number
  totalProducts: number
  totalAssignments: number
  pendingAssignments: number
  activeBoutiques: number
  totalDeliveryPersons: number
  deliveryPersonAssignments: number
  stockValue: {
    total: number
    warehouse: number
    boutiques: number
  }
}

interface RecentActivity {
  id: string
  type: string
  description: string
  date: string
  status?: string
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

const AdminDashboard = () => {
  const { user, authenticatedFetch } = useAuth() // Updated to use authenticatedFetch
  const [stats, setStats] = useState<DashboardStats>({
    totalBoutiques: 0,
    totalUsers: 0,
    totalProducts: 0,
    totalAssignments: 0,
    pendingAssignments: 0,
    activeBoutiques: 0,
    totalDeliveryPersons: 0,
    deliveryPersonAssignments: 0,
    stockValue: {
      total: 0,
      warehouse: 0,
      boutiques: 0
    }
  })
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([])
  const [deliveryPersonAssignments, setDeliveryPersonAssignments] = useState<DeliveryPersonAssignment[]>([])
  const [activities, setActivities] = useState<Activity[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  
  // Revenue states
  const [revenuePeriod, setRevenuePeriod] = useState<'day' | 'week' | 'month'>('day')
  const [boutiqueRevenue, setBoutiqueRevenue] = useState<any>(null)
  const [deliveryPersonRevenue, setDeliveryPersonRevenue] = useState<any>(null)
  const [loadingRevenue, setLoadingRevenue] = useState(false)
  const [selectedBoutiqueFilter, setSelectedBoutiqueFilter] = useState<string>('')
  const [selectedDeliveryPersonFilter, setSelectedDeliveryPersonFilter] = useState<string>('')
  const [allBoutiques, setAllBoutiques] = useState<any[]>([])
  const [allDeliveryPersons, setAllDeliveryPersons] = useState<any[]>([])
  const [expandedBoutiques, setExpandedBoutiques] = useState<Set<string>>(new Set())

  const markAsRead = async (notificationId: string) => {
    try {
      const response = await authenticatedFetch(`/api/notifications/${notificationId}`, {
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
    if (!authenticatedFetch) {
      console.error('authenticatedFetch non disponible')
      setLoading(false)
      return
    }
    
    console.log('🔄 fetchDashboardData démarré avec authenticatedFetch')
    try {
      // Appels API avec gestion d'erreur individuelle
      const apiCalls = [
        { key: 'boutiques', url: '/api/boutiques' },
        { key: 'users', url: '/api/users' },
        { key: 'products', url: '/api/warehouse/products' },
        { key: 'assignments', url: '/api/warehouse/assignments' },
        { key: 'deliveryPersons', url: '/api/users?role=LIVREUR' },
        { key: 'stockValue', url: '/api/dashboard/stock-value' },
        { key: 'activities', url: '/api/activities?role=ADMIN' },
        { key: 'notifications', url: `/api/notifications?userId=${user?._id}&status=UNREAD` }
      ]

      const results: Record<string, any> = {}
      
      for (const call of apiCalls) {
        try {
          const response = await authenticatedFetch(call.url)
          if (response.ok) {
            results[call.key] = await response.json()
          } else {
            console.warn(`Erreur ${response.status} pour ${call.url}`)
            results[call.key] = call.key === 'stockValue' ? { total: { value: 0, warehouseValue: 0, boutiqueValue: 0 } } : []
          }
        } catch (error) {
          console.warn(`Erreur réseau pour ${call.url}:`, error)
          results[call.key] = call.key === 'stockValue' ? { total: { value: 0, warehouseValue: 0, boutiqueValue: 0 } } : []
        }
      }

      const boutiques = results.boutiques || []
      const users = results.users || []
      const products = results.products || []
      const assignments = results.assignments || []
      const deliveryPersons = results.deliveryPersons || []
      const stockValue = results.stockValue || { total: { value: 0, warehouseValue: 0, boutiqueValue: 0 } }
      const activitiesData = results.activities || { activities: [] }
      const notifications = results.notifications || []

      setStats({
        totalBoutiques: boutiques.length,
        totalUsers: users.length,
        totalProducts: products.length,
        totalAssignments: assignments.length,
        pendingAssignments: assignments.filter((a: any) => a.status === 'PENDING').length,
        activeBoutiques: boutiques.filter((b: any) => b.isActive).length,
        totalDeliveryPersons: deliveryPersons.length,
        deliveryPersonAssignments: assignments.filter((a: any) => a.deliveryPerson).length,
        stockValue: {
          total: stockValue.total?.value || 0,
          warehouse: stockValue.total?.warehouseValue || 0,
          boutiques: stockValue.total?.boutiqueValue || 0
        }
      })

      // Simuler des activités récentes
      setRecentActivities([
        {
          id: '1',
          type: 'donation',
          description: 'Nouveau don de 50 produits vers Boutique A',
          date: new Date().toISOString(),
          status: 'PENDING'
        },
        {
          id: '2',
          type: 'user',
          description: 'Nouvel utilisateur créé: Jean Dupont',
          date: new Date(Date.now() - 3600000).toISOString(),
          status: 'SUCCESS'
        },
        {
          id: '3',
          type: 'boutique',
          description: 'Boutique B désactivée',
          date: new Date(Date.now() - 7200000).toISOString(),
          status: 'WARNING'
        }
      ])

      setDeliveryPersonAssignments(assignments.filter((a: any) => a.deliveryPerson).slice(0, 5))
      setActivities(activitiesData.activities || [])
      setNotifications(notifications)

    } catch (error) {
      console.error('Erreur lors du chargement des données:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchRevenueData = async () => {
    if (!authenticatedFetch) {
      console.error('authenticatedFetch non disponible pour fetchRevenueData')
      setLoadingRevenue(false)
      return
    }
    
    setLoadingRevenue(true)
    try {
      let boutiqueUrl = `/api/admin/revenue/boutiques?period=${revenuePeriod}`
      let deliveryPersonUrl = `/api/admin/revenue/delivery-persons?period=${revenuePeriod}`

      if (selectedBoutiqueFilter) {
        boutiqueUrl += `&boutiqueId=${selectedBoutiqueFilter}`
        deliveryPersonUrl += `&boutiqueId=${selectedBoutiqueFilter}`
      }

      if (selectedDeliveryPersonFilter) {
        deliveryPersonUrl += `&deliveryPersonId=${selectedDeliveryPersonFilter}`
      }

      try {
        const [boutiquesRes, deliveryPersonsRes] = await Promise.all([
          authenticatedFetch(boutiqueUrl).catch(err => {
            console.error('❌ Erreur fetch boutique revenue:', err)
            console.error('   URL:', boutiqueUrl)
            // Retourner une réponse d'erreur au lieu de throw
            return new Response(JSON.stringify({ error: err.message }), { status: 500 })
          }),
          authenticatedFetch(deliveryPersonUrl).catch(err => {
            console.error('❌ Erreur fetch delivery person revenue:', err)
            console.error('   URL:', deliveryPersonUrl)
            // Retourner une réponse d'erreur au lieu de throw
            return new Response(JSON.stringify({ error: err.message }), { status: 500 })
          })
        ])

        if (boutiquesRes.ok) {
          try {
            const data = await boutiquesRes.json()
            setBoutiqueRevenue(data)
          } catch (parseError) {
            console.error('❌ Erreur parsing boutique revenue:', parseError)
          }
        } else {
          console.warn('⚠️ Réponse boutique revenue non-OK:', boutiquesRes.status)
        }

        if (deliveryPersonsRes.ok) {
          try {
            const data = await deliveryPersonsRes.json()
            setDeliveryPersonRevenue(data)
          } catch (parseError) {
            console.error('❌ Erreur parsing delivery person revenue:', parseError)
          }
        } else {
          console.warn('⚠️ Réponse delivery person revenue non-OK:', deliveryPersonsRes.status)
        }
      } catch (fetchError) {
        console.error('❌ Erreur lors des requêtes fetch:', fetchError)
        // Ne pas bloquer l'interface, juste logger l'erreur
      }
    } catch (error) {
      console.error('❌ Erreur lors du chargement des recettes:', error)
    } finally {
      setLoadingRevenue(false)
    }
  }

  // Charger la liste des boutiques et livreurs pour les menus déroulants
  useEffect(() => {
    const fetchFiltersData = async () => {
      try {
        // Récupérer toutes les boutiques
        const boutiquesRes = await authenticatedFetch('/api/boutiques').catch(err => {
          console.error('Erreur fetch boutiques:', err)
          return new Response(JSON.stringify({ error: err.message }), { status: 500 })
        })

        if (boutiquesRes.ok) {
          const data = await boutiquesRes.json()
          setAllBoutiques(Array.isArray(data) ? data : [])
        }

        // Récupérer tous les livreurs (déjà filtré par ADMIN)
        const deliveryPersonsRes = await authenticatedFetch('/api/users?role=LIVREUR').catch(err => {
          console.error('Erreur fetch livreurs:', err)
          return new Response(JSON.stringify({ error: err.message }), { status: 500 })
        })

        if (deliveryPersonsRes.ok) {
          const data = await deliveryPersonsRes.json()
          setAllDeliveryPersons(Array.isArray(data) ? data : [])
        }
      } catch (error) {
        console.error('Erreur lors du chargement des filtres:', error)
      }
    }

    fetchFiltersData()
  }, [authenticatedFetch])

  // Filtrer les livreurs en fonction de la boutique sélectionnée basé sur leurs commandes
  const getFilteredDeliveryPersons = () => {
    if (!selectedBoutiqueFilter || selectedBoutiqueFilter === '') {
      // Si aucune boutique sélectionnée, retourner tous les livreurs
      return allDeliveryPersons
    }

    // Filtrer les livreurs qui ont des commandes pour la boutique sélectionnée
    // On va utiliser le boutiqueRevenue.boutiques pour savoir quels livreurs ont des commandes
    if (boutiqueRevenue?.boutiques) {
      const selectedBoutique = boutiqueRevenue.boutiques.find(
        (b: any) => b.boutique?._id === selectedBoutiqueFilter
      )
      
      if (selectedBoutique?.deliveryPersons) {
        const deliveryPersonIds = selectedBoutique.deliveryPersons.map(
          (dp: any) => dp.deliveryPerson._id
        )
        return allDeliveryPersons.filter(dp => 
          deliveryPersonIds.includes(dp._id)
        )
      }
    }

    // Fallback: utiliser le boutiqueId du livreur
    return allDeliveryPersons.filter(dp => {
      const dpBoutiqueId = dp.boutiqueId?.toString() || dp.boutiqueId
      return dpBoutiqueId === selectedBoutiqueFilter
    })
  }

  useEffect(() => {
    if (user?.email && authenticatedFetch) {
      fetchDashboardData()
      fetchRevenueData()
    }
  }, [user?.email, authenticatedFetch])

  useEffect(() => {
    if (authenticatedFetch) {
      fetchRevenueData()
    }
  }, [revenuePeriod, selectedBoutiqueFilter, selectedDeliveryPersonFilter, authenticatedFetch])

  // Ajouter un interval pour rafraîchir les données toutes les 30 secondes
  useEffect(() => {
    if (!authenticatedFetch) return
    
    const interval = setInterval(() => {
      fetchRevenueData()
    }, 30000) // Rafraîchir toutes les 30 secondes

    return () => clearInterval(interval)
  }, [revenuePeriod, selectedBoutiqueFilter, selectedDeliveryPersonFilter, authenticatedFetch])

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'donation': return <HandHeart className="w-5 h-5" />
      case 'user': return <Users className="w-5 h-5" />
      case 'boutique': return <Building2 className="w-5 h-5" />
      default: return <Package className="w-5 h-5" />
    }
  }

  const getActivityColor = (status?: string) => {
    switch (status) {
      case 'PENDING': return 'text-warning'
      case 'SUCCESS': return 'text-success'
      case 'WARNING': return 'text-error'
      default: return 'text-info'
    }
  }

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
          <TrendingUp className="w-8 h-8 text-primary-content" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Tableau de Bord Administrateur</h1>
          <p className="text-base-content/70">Vue d'ensemble du système</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-primary">
            <Building2 className="w-8 h-8" />
          </div>
          <div className="stat-title">Boutiques</div>
          <div className="stat-value text-primary">{stats.totalBoutiques}</div>
          <div className="stat-desc">{stats.activeBoutiques} actives</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-secondary">
            <Users className="w-8 h-8" />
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

        <div className="stat bg-base-100 rounded-lg shadow col-span-2">
          <div className="stat-figure text-primary">
            <TrendingUp className="w-8 h-8" />
          </div>
          <div className="stat-title">Valeur Totale du Stock</div>
          <div className="stat-value text-primary">{stats.stockValue.total.toLocaleString('fr-FR')} FCFA</div>
          <div className="stat-desc">
            Dépôt: {stats.stockValue.warehouse.toLocaleString('fr-FR')} FCFA | 
            Boutiques: {stats.stockValue.boutiques.toLocaleString('fr-FR')} FCFA
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card bg-base-100 shadow">
        <div className="card-body">
          <h2 className="card-title">Actions Rapides</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <a href="/boutiques/new" className="btn btn-primary">
              <Building2 className="w-4 h-4" />
              Nouvelle Boutique
            </a>
            <a href="/users/new" className="btn btn-secondary">
              <Users className="w-4 h-4" />
              Nouvel Utilisateur
            </a>
            <a href="/boutiques" className="btn btn-accent">
              <Building2 className="w-4 h-4" />
              Gérer Boutiques
            </a>
            <a href="/users" className="btn btn-info">
              <Users className="w-4 h-4" />
              Gérer Utilisateurs
            </a>
          </div>
        </div>
      </div>

      {/* Revenue Reports */}
      <div className="card bg-base-100 shadow">
        <div className="card-body">
          <div className="flex justify-between items-center mb-4">
            <h2 className="card-title text-2xl">
              <DollarSign className="w-6 h-6" />
              Rapports de Recettes
            </h2>
            <div className="flex gap-2">
              <button
                className={`btn btn-sm ${revenuePeriod === 'day' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setRevenuePeriod('day')}
              >
                <Calendar className="w-4 h-4" />
                Jour
              </button>
              <button
                className={`btn btn-sm ${revenuePeriod === 'week' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setRevenuePeriod('week')}
              >
                <Calendar className="w-4 h-4" />
                Semaine
              </button>
              <button
                className={`btn btn-sm ${revenuePeriod === 'month' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setRevenuePeriod('month')}
              >
                <Calendar className="w-4 h-4" />
                Mois
              </button>
            </div>
          </div>

          {/* Filtres Boutique et Livreur */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 p-4 bg-base-200 rounded-lg">
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold">Filtrer par Boutique</span>
              </label>
              <select
                className="select select-bordered"
                value={selectedBoutiqueFilter}
                onChange={(e) => {
                  setSelectedBoutiqueFilter(e.target.value)
                  setSelectedDeliveryPersonFilter('') // Réinitialiser le filtre livreur
                }}
              >
                <option value="">Toutes les boutiques</option>
                {allBoutiques.map(boutique => (
                  <option key={boutique._id} value={boutique._id}>
                    {boutique.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold">Filtrer par Livreur</span>
              </label>
              <select
                className="select select-bordered"
                value={selectedDeliveryPersonFilter}
                onChange={(e) => setSelectedDeliveryPersonFilter(e.target.value)}
              >
                <option value="">
                  {selectedBoutiqueFilter 
                    ? 'Tous les livreurs de cette boutique'
                    : 'Tous les livreurs (toutes boutiques)'
                  }
                </option>
                {getFilteredDeliveryPersons()
                  .map(deliveryPerson => {
                    const boutiqueIdStr = deliveryPerson.boutiqueId?.toString() || deliveryPerson.boutiqueId
                    const boutique = allBoutiques.find(b => (b._id?.toString() || b._id) === boutiqueIdStr)
                    return (
                      <option key={deliveryPerson._id} value={deliveryPerson._id}>
                        {deliveryPerson.firstName} {deliveryPerson.lastName}
                        {!selectedBoutiqueFilter && boutique && ` (${boutique.name})`}
                      </option>
                    )
                  })}
              </select>
              {selectedBoutiqueFilter && getFilteredDeliveryPersons().length === 0 && (
                <label className="label">
                  <span className="label-text-alt text-warning">Aucun livreur pour cette boutique</span>
                </label>
              )}
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold">Actions</span>
              </label>
              <button
                className="btn btn-outline"
                onClick={() => {
                  setSelectedBoutiqueFilter('')
                  setSelectedDeliveryPersonFilter('')
                }}
              >
                Réinitialiser les filtres
              </button>
            </div>
          </div>

          {loadingRevenue ? (
            <div className="flex justify-center py-8">
              <span className="loading loading-spinner loading-lg"></span>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Global Revenue Summary */}
              {boutiqueRevenue?.globalTotals && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gradient-to-r from-success/20 to-primary/20 rounded-lg">
                  <div className="stat">
                    <div className="stat-title">Recette Totale</div>
                    <div className="stat-value text-2xl text-success">
                      {boutiqueRevenue.globalTotals.totalRevenue.toLocaleString('fr-FR')} FCFA
                    </div>
                    <div className="stat-desc">
                      {boutiqueRevenue.globalTotals.totalOrders} commandes
                    </div>
                  </div>
                  <div className="stat">
                    <div className="stat-title">Commandes Payées</div>
                    <div className="stat-value text-2xl text-info">
                      {boutiqueRevenue.globalTotals.totalPaidOrders}
                    </div>
                    <div className="stat-desc">
                      {boutiqueRevenue.globalTotals.totalUnpaidOrders} impayées
                    </div>
                  </div>
                  <div className="stat">
                    <div className="stat-title">Boutiques</div>
                    <div className="stat-value text-2xl text-primary">
                      {boutiqueRevenue.globalTotals.totalBoutiques}
                    </div>
                    <div className="stat-desc">Avec activité</div>
                  </div>
                </div>
              )}

              {/* Graphiques de visualisation */}
              {boutiqueRevenue?.boutiques && boutiqueRevenue.boutiques.length > 0 && (
                <div className="card bg-base-100 shadow-xl">
                  <div className="card-body">
                    <h3 className="card-title text-2xl mb-4 flex items-center gap-2">
                      <BarChart3 className="w-6 h-6" />
                      Visualisation des Données
                    </h3>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Graphique en barres: Recettes par Boutique */}
                      <div className="p-4 bg-base-200 rounded-lg">
                        <h4 className="font-bold mb-4 flex items-center gap-2">
                          <Building2 className="w-4 h-4" />
                          Recettes par Boutique
                        </h4>
                        <ResponsiveContainer width="100%" height={300}>
                          <BarChart data={boutiqueRevenue.boutiques.map((b: any) => ({
                            name: b.boutique?.name || 'N/A',
                            recette: b.totalRevenue,
                            commandes: b.totalOrders
                          }))}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip 
                              formatter={(value: any) => `${value.toLocaleString('fr-FR')} FCFA`}
                            />
                            <Legend />
                            <Bar dataKey="recette" fill="#10b981" name="Recette (FCFA)" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Graphique circulaire: Répartition des commandes */}
                      <div className="p-4 bg-base-200 rounded-lg">
                        <h4 className="font-bold mb-4 flex items-center gap-2">
                          <PieChart className="w-4 h-4" />
                          Répartition des Commandes
                        </h4>
                        <ResponsiveContainer width="100%" height={300}>
                          <RePieChart>
                            <Pie
                              data={boutiqueRevenue.boutiques.map((b: any, index: number) => ({
                                name: b.boutique?.name || 'N/A',
                                value: b.totalOrders,
                                color: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'][index % 4]
                              }))}
                              cx="50%"
                              cy="50%"
                              labelLine={false}
                              label={({ name, percent }: any) => `${name}: ${(percent * 100).toFixed(0)}%`}
                              outerRadius={80}
                              fill="#8884d8"
                              dataKey="value"
                            >
                              {boutiqueRevenue.boutiques.map((entry: any, index: number) => (
                                <Cell key={`cell-${index}`} fill={['#3b82f6', '#10b981', '#f59e0b', '#ef4444'][index % 4]} />
                              ))}
                            </Pie>
                            <Tooltip />
                          </RePieChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Graphique en barres: Commandes par Livreur (si une boutique est sélectionnée) */}
                      {selectedBoutiqueFilter && boutiqueRevenue.boutiques.find((b: any) => b.boutique?._id === selectedBoutiqueFilter)?.deliveryPersons && (
                        <div className="p-4 bg-base-200 rounded-lg lg:col-span-2">
                          <h4 className="font-bold mb-4 flex items-center gap-2">
                            <Truck className="w-4 h-4" />
                            Performance des Livreurs
                          </h4>
                          <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={boutiqueRevenue.boutiques
                              .find((b: any) => b.boutique?._id === selectedBoutiqueFilter)
                              ?.deliveryPersons.map((dp: any) => ({
                                name: `${dp.deliveryPerson.firstName} ${dp.deliveryPerson.lastName}`,
                                recette: dp.totalRevenue,
                                commandes: dp.totalOrders,
                                payees: dp.paidOrders,
                                impayees: dp.unpaidOrders
                              })) || []}
                            >
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="name" />
                              <YAxis />
                              <Tooltip 
                                formatter={(value: any, name: string) => 
                                  name === 'recette' ? `${value.toLocaleString('fr-FR')} FCFA` : value
                                }
                              />
                              <Legend />
                              <Bar dataKey="recette" fill="#10b981" name="Recette (FCFA)" />
                              <Bar dataKey="commandes" fill="#3b82f6" name="Commandes" />
                              <Bar dataKey="payees" fill="#06b6d4" name="Payées" />
                              <Bar dataKey="impayees" fill="#f59e0b" name="Impayées" />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Revenue by Boutique avec détails par livreur */}
              {boutiqueRevenue?.boutiques && boutiqueRevenue.boutiques.length > 0 && (
                <div>
                  <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <Building2 className="w-5 h-5" />
                    Chiffre d'Affaires par Boutique
                  </h3>
                  <div className="space-y-4">
                    {boutiqueRevenue.boutiques.map((boutique: any, index: number) => {
                      const boutiqueId = boutique.boutique?._id
                      const isExpanded = boutiqueId ? expandedBoutiques.has(boutiqueId) : false
                      
                      const toggleBoutique = () => {
                        if (!boutiqueId) return
                        setExpandedBoutiques(prev => {
                          const newSet = new Set(prev)
                          if (newSet.has(boutiqueId)) {
                            newSet.delete(boutiqueId)
                          } else {
                            newSet.add(boutiqueId)
                          }
                          return newSet
                        })
                      }
                      
                      return (
                        <div key={boutiqueId || `boutique-${index}`} className="card bg-base-200 shadow">
                          <div className="card-body p-4">
                            {/* En-tête de la boutique */}
                            <div className="flex items-center justify-between cursor-pointer" onClick={toggleBoutique}>
                              <div className="flex-1">
                                <div className="flex items-center gap-3">
                                  <Building2 className="w-6 h-6 text-primary" />
                                  <div>
                                    <h4 className="font-bold text-lg">{boutique.boutique?.name || 'Boutique inconnue'}</h4>
                                    {boutique.boutique?.address && (
                                      <p className="text-sm opacity-70">{boutique.boutique.address}</p>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-6">
                                <div className="text-right">
                                  <div className="text-2xl font-bold text-success">
                                    {boutique.totalRevenue.toLocaleString('fr-FR')} FCFA
                                  </div>
                                  <div className="text-sm opacity-70">Chiffre d'affaires</div>
                                </div>
                                <div className="stats stats-horizontal shadow">
                                  <div className="stat py-2 px-4">
                                    <div className="stat-title text-xs">Commandes</div>
                                    <div className="stat-value text-lg">{boutique.totalOrders}</div>
                                  </div>
                                  <div className="stat py-2 px-4">
                                    <div className="stat-title text-xs">Payées</div>
                                    <div className="stat-value text-lg text-success">{boutique.paidOrders}</div>
                                  </div>
                                  <div className="stat py-2 px-4">
                                    <div className="stat-title text-xs">Impayées</div>
                                    <div className="stat-value text-lg text-warning">{boutique.unpaidOrders}</div>
                                  </div>
                                </div>
                                <button className={`btn btn-sm btn-ghost ${isExpanded ? 'rotate-180' : ''}`}>
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                  </svg>
                                </button>
                              </div>
                            </div>

                            {/* Détails par livreur (expandable) */}
                            {isExpanded && boutique.deliveryPersons && boutique.deliveryPersons.length > 0 && (
                              <div className="mt-4 pt-4 border-t border-base-300">
                                <h5 className="font-semibold mb-3 flex items-center gap-2">
                                  <Truck className="w-4 h-4" />
                                  Détail par Livreur ({boutique.deliveryPersons.length})
                                </h5>
                                <div className="overflow-x-auto">
                                  <table className="table table-sm table-zebra">
                                    <thead>
                                      <tr>
                                        <th>Livreur</th>
                                        <th className="text-right">Recette</th>
                                        <th className="text-center">Commandes</th>
                                        <th className="text-center">Livrées</th>
                                        <th className="text-center">Payées</th>
                                        <th className="text-center">Impayées</th>
                                        <th className="text-right">💰 Commissions</th>
                                        <th className="text-right">Panier Moyen</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {boutique.deliveryPersons.map((dp: any, dpIndex: number) => (
                                        <tr key={dp.deliveryPerson?._id || `dp-${dpIndex}`}>
                                          <td>
                                            <div className="font-medium">
                                              {dp.deliveryPerson?.firstName} {dp.deliveryPerson?.lastName}
                                            </div>
                                            {dp.deliveryPerson?.phone && (
                                              <div className="text-xs opacity-70">{dp.deliveryPerson.phone}</div>
                                            )}
                                          </td>
                                          <td className="text-right font-bold text-success">
                                            {dp.totalRevenue.toLocaleString('fr-FR')} FCFA
                                          </td>
                                          <td className="text-center">
                                            <span className="badge badge-sm">{dp.totalOrders}</span>
                                          </td>
                                          <td className="text-center">
                                            <span className="badge badge-sm badge-info">{dp.deliveredOrders}</span>
                                          </td>
                                          <td className="text-center">
                                            <span className="badge badge-sm badge-success">{dp.paidOrders}</span>
                                          </td>
                                          <td className="text-center">
                                            <span className="badge badge-sm badge-warning">{dp.unpaidOrders}</span>
                                          </td>
                                          <td className="text-right font-bold text-secondary">
                                            {(dp.totalCommission || 0).toLocaleString('fr-FR')} FCFA
                                          </td>
                                          <td className="text-right">
                                            {Math.round(dp.averageOrderValue).toLocaleString('fr-FR')} FCFA
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                    <tfoot>
                                      <tr className="font-bold">
                                        <td>Total</td>
                                        <td className="text-right text-success">
                                          {boutique.deliveryPersons.reduce((sum: number, dp: any) => sum + dp.totalRevenue, 0).toLocaleString('fr-FR')} FCFA
                                        </td>
                                        <td className="text-center">
                                          {boutique.deliveryPersons.reduce((sum: number, dp: any) => sum + dp.totalOrders, 0)}
                                        </td>
                                        <td className="text-center">
                                          {boutique.deliveryPersons.reduce((sum: number, dp: any) => sum + dp.deliveredOrders, 0)}
                                        </td>
                                        <td className="text-center">
                                          {boutique.deliveryPersons.reduce((sum: number, dp: any) => sum + dp.paidOrders, 0)}
                                        </td>
                                        <td className="text-center">
                                          {boutique.deliveryPersons.reduce((sum: number, dp: any) => sum + dp.unpaidOrders, 0)}
                                        </td>
                                        <td className="text-right text-secondary">
                                          {boutique.deliveryPersons.reduce((sum: number, dp: any) => sum + (dp.totalCommission || 0), 0).toLocaleString('fr-FR')} FCFA
                                        </td>
                                        <td></td>
                                      </tr>
                                    </tfoot>
                                  </table>
                                </div>
                              </div>
                            )}
                            
                            {isExpanded && (!boutique.deliveryPersons || boutique.deliveryPersons.length === 0) && (
                              <div className="mt-4 pt-4 border-t border-base-300 text-center text-sm opacity-70">
                                Aucun livreur avec des commandes pour cette boutique
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Revenue by Delivery Person */}
              {deliveryPersonRevenue?.deliveryPersons && deliveryPersonRevenue.deliveryPersons.length > 0 && (
                <div>
                  <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <Truck className="w-5 h-5" />
                    Recettes par Livreur
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="table table-zebra">
                      <thead>
                        <tr>
                          <th>Livreur</th>
                          <th>Boutique</th>
                          <th className="text-right">Recette</th>
                          <th className="text-center">Commandes</th>
                          <th className="text-center">Livrées</th>
                          <th className="text-center">Payées</th>
                          <th className="text-right">💰 Commissions</th>
                          <th className="text-right">Panier Moyen</th>
                        </tr>
                      </thead>
                      <tbody>
                        {deliveryPersonRevenue.deliveryPersons.map((dp: any, index: number) => (
                          <tr key={dp.deliveryPerson?._id || `dp-${index}`}>
                            <td>
                              <div className="font-bold">
                                {dp.deliveryPerson?.firstName} {dp.deliveryPerson?.lastName}
                              </div>
                              {dp.deliveryPerson?.phone && (
                                <div className="text-sm opacity-50">{dp.deliveryPerson.phone}</div>
                              )}
                            </td>
                            <td>
                              <span className="badge">{dp.boutique?.name || 'N/A'}</span>
                            </td>
                            <td className="text-right font-bold text-success">
                              {dp.totalRevenue.toLocaleString('fr-FR')} FCFA
                            </td>
                            <td className="text-center">
                              <span className="badge badge-lg">{dp.totalOrders}</span>
                            </td>
                            <td className="text-center">
                              <span className="badge badge-info">{dp.deliveredOrders}</span>
                            </td>
                            <td className="text-center">
                              <span className="badge badge-success">{dp.paidOrders}</span>
                            </td>
                            <td className="text-right font-bold text-secondary">
                              {(dp.totalCommission || 0).toLocaleString('fr-FR')} FCFA
                            </td>
                            <td className="text-right">
                              {Math.round(dp.averageOrderValue).toLocaleString('fr-FR')} FCFA
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {(!boutiqueRevenue?.boutiques || boutiqueRevenue.boutiques.length === 0) && 
               (!deliveryPersonRevenue?.deliveryPersons || deliveryPersonRevenue.deliveryPersons.length === 0) && (
                <div className="text-center py-8 text-base-content/50">
                  <DollarSign className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>Aucune recette trouvée pour cette période</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activities */}
      <div className="card bg-base-100 shadow">
        <div className="card-body">
          <h2 className="card-title">Activités Récentes</h2>
          <div className="space-y-4">
            {recentActivities.map((activity, index) => (
              <div key={activity._id || `activity-${index}`} className="flex items-center gap-4 p-3 bg-base-200 rounded-lg">
                <div className={`p-2 rounded-lg ${getActivityColor(activity.status)}`}>
                  {getActivityIcon(activity.type)}
                </div>
                <div className="flex-1">
                  <p className="font-medium">{activity.description}</p>
                  <p className="text-sm text-base-content/70">
                    {new Date(activity.date).toLocaleString('fr-FR')}
                  </p>
                </div>
                {activity.status && (
                  <div className={`badge ${
                    activity.status === 'PENDING' ? 'badge-warning' :
                    activity.status === 'SUCCESS' ? 'badge-success' :
                    activity.status === 'WARNING' ? 'badge-error' : 'badge-info'
                  }`}>
                    {activity.status}
                  </div>
                )}
              </div>
            ))}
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
                .map((assignment, index) => (
                <div key={assignment._id || `assignment-${index}`} className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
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
              {notifications.slice(0, 3).map((notification, index) => (
                <div key={notification._id || `notification-${index}`} className="flex items-center justify-between p-3 bg-base-100 rounded-lg">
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
              {activities.slice(0, 10).map((activity, index) => (
                <div key={activity._id || `activity-detail-${index}`} className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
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

export default AdminDashboard
