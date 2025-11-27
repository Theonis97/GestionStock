"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../../components/Wrapper'
import { useAuth } from '../../contexts/AuthContext'
import { Truck, Phone, Mail, MapPin, Calendar, DollarSign, Package, CheckCircle, XCircle, AlertTriangle, User } from 'lucide-react'
import { toast } from 'react-toastify'

interface DeliveryPerson {
  _id: string
  firstName: string
  lastName: string
  email: string
  phone?: string
  role: string
  boutiqueId?: string
  isActive: boolean
  currentBalance?: number
  licenseNumber?: string
  vehiclePlate?: string
  vehicleType?: string
  createdAt: string
  updatedAt: string
}

interface DeliveryPersonStats {
  totalOrders: number
  completedOrders: number
  pendingOrders: number
  totalRevenue: number
  paidAmount: number
  unpaidAmount: number
}

export default function MyDeliveryPersonsPage() {
  const { user } = useAuth()
  const [deliveryPersons, setDeliveryPersons] = useState<DeliveryPerson[]>([])
  const [stats, setStats] = useState<Map<string, DeliveryPersonStats>>(new Map())
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])

  useEffect(() => {
    if (user?.email) {
      fetchDeliveryPersons()
      fetchStats()
    }
  }, [user?.email, selectedDate])

  const fetchDeliveryPersons = async () => {
    try {
      if (!user?.boutiqueId) {
        toast.error('Aucune boutique assignée')
        setLoading(false)
        return
      }

      setLoading(true)
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`/api/users?role=LIVREUR&boutiqueId=${user.boutiqueId}`, {
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        }
      })

      if (response.ok) {
        const data = await response.json()
        console.log(`📊 Livreurs reçus de l'API: ${data.length}`)
        console.log(`🏪 Ma boutique ID: ${user.boutiqueId}`)
        
        // L'API filtre déjà par boutique, pas besoin de filtrer à nouveau
        // On garde tous les livreurs reçus de l'API
        setDeliveryPersons(data)
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors du chargement des livreurs')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors du chargement des livreurs')
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`/api/caissiere/delivery-persons/stats?date=${selectedDate}`, {
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        }
      })

      if (response.ok) {
        const data = await response.json()
        const statsMap = new Map<string, DeliveryPersonStats>()
        
        if (data.deliveryPersonsStats) {
          data.deliveryPersonsStats.forEach((stat: any) => {
            statsMap.set(stat.deliveryPerson._id, {
              totalOrders: stat.totalOrders,
              completedOrders: stat.completedOrders,
              pendingOrders: stat.pendingOrders,
              totalRevenue: stat.totalAmount,
              paidAmount: stat.paidAmount,
              unpaidAmount: stat.unpaidAmount
            })
          })
        }
        
        setStats(statsMap)
      }
    } catch (error) {
      console.error('Erreur lors du chargement des statistiques:', error)
    }
  }

  const getVehicleTypeLabel = (type?: string) => {
    if (!type) return 'Non spécifié'
    switch (type) {
      case 'MOTO': return 'Moto'
      case 'VOITURE': return 'Voiture'
      case 'CAMION': return 'Camion'
      case 'VAN': return 'Van'
      default: return type
    }
  }

  const getVehicleTypeColor = (type?: string) => {
    switch (type) {
      case 'MOTO': return 'badge-warning'
      case 'VOITURE': return 'badge-info'
      case 'CAMION': return 'badge-error'
      case 'VAN': return 'badge-success'
      default: return 'badge-ghost'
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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-primary rounded-lg">
              <Truck className="w-8 h-8 text-primary-content" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Mes Livreurs</h1>
              <p className="text-base-content/70">Gestion des livreurs de ma boutique</p>
            </div>
          </div>
          
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">Date</span>
            </label>
            <input
              type="date"
              className="input input-bordered"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>
        </div>

        {/* Stats Summary */}
        {deliveryPersons.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="stat bg-base-200 rounded-lg shadow">
              <div className="stat-figure text-primary">
                <Truck className="w-8 h-8" />
              </div>
              <div className="stat-title">Total Livreurs</div>
              <div className="stat-value text-primary">{deliveryPersons.length}</div>
              <div className="stat-desc">Actifs</div>
            </div>

            <div className="stat bg-base-200 rounded-lg shadow">
              <div className="stat-figure text-success">
                <Package className="w-8 h-8" />
              </div>
              <div className="stat-title">Commandes Total</div>
              <div className="stat-value text-success">
                {Array.from(stats.values()).reduce((sum, s) => sum + s.totalOrders, 0)}
              </div>
              <div className="stat-desc">Pour le {new Date(selectedDate).toLocaleDateString('fr-FR')}</div>
            </div>

            <div className="stat bg-base-200 rounded-lg shadow">
              <div className="stat-figure text-info">
                <CheckCircle className="w-8 h-8" />
              </div>
              <div className="stat-title">Livrées</div>
              <div className="stat-value text-info">
                {Array.from(stats.values()).reduce((sum, s) => sum + s.completedOrders, 0)}
              </div>
              <div className="stat-desc">Commandes complétées</div>
            </div>

            <div className="stat bg-base-200 rounded-lg shadow">
              <div className="stat-figure text-warning">
                <DollarSign className="w-8 h-8" />
              </div>
              <div className="stat-title">Recette Totale</div>
              <div className="stat-value text-warning">
                {Array.from(stats.values()).reduce((sum, s) => sum + s.totalRevenue, 0).toLocaleString('fr-FR')} FCFA
              </div>
              <div className="stat-desc">Chiffre d'affaires</div>
            </div>
          </div>
        )}

        {/* Delivery Persons List */}
        {deliveryPersons.length === 0 ? (
          <div className="card bg-base-200 shadow">
            <div className="card-body text-center py-12">
              <Truck className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <h3 className="text-xl font-bold mb-2">Aucun livreur trouvé</h3>
              <p className="text-base-content/70 mb-4">
                Aucun livreur n'a de commandes pour votre boutique.
              </p>
              {user?.boutiqueId && (
                <div className="text-sm opacity-70 bg-base-300 p-4 rounded-lg inline-block">
                  <p className="font-semibold mb-2">Informations de diagnostic:</p>
                  <p>🏪 Boutique ID: <code className="font-mono">{user.boutiqueId}</code></p>
                  <p className="mt-2 text-xs">
                    Les livreurs s'affichent s'ils ont des commandes pour cette boutique.
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {deliveryPersons.map((dp) => {
              const dpStats = stats.get(dp._id) || {
                totalOrders: 0,
                completedOrders: 0,
                pendingOrders: 0,
                totalRevenue: 0,
                paidAmount: 0,
                unpaidAmount: 0
              }

              return (
                <div key={dp._id} className="card bg-base-100 shadow-lg hover:shadow-xl transition-shadow">
                  <div className="card-body">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="avatar placeholder">
                          <div className="bg-primary text-primary-content rounded-full w-12">
                            <span className="text-lg font-bold">
                              {dp.firstName.charAt(0)}{dp.lastName.charAt(0)}
                            </span>
                          </div>
                        </div>
                        <div>
                          <h3 className="font-bold text-lg">
                            {dp.firstName} {dp.lastName}
                          </h3>
                          {dp.phone && (
                            <div className="flex items-center gap-1 text-sm opacity-70">
                              <Phone className="w-3 h-3" />
                              {dp.phone}
                            </div>
                          )}
                        </div>
                      </div>
                      {dp.isActive ? (
                        <span className="badge badge-success">Actif</span>
                      ) : (
                        <span className="badge badge-error">Inactif</span>
                      )}
                    </div>

                    {/* Vehicle Info */}
                    {(dp.vehicleType || dp.vehiclePlate || dp.licenseNumber) && (
                      <div className="space-y-2 mb-4 p-3 bg-base-200 rounded-lg">
                        {dp.vehicleType && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm opacity-70">Véhicule</span>
                            <span className={`badge ${getVehicleTypeColor(dp.vehicleType)}`}>
                              {getVehicleTypeLabel(dp.vehicleType)}
                            </span>
                          </div>
                        )}
                        {dp.vehiclePlate && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm opacity-70">Plaque</span>
                            <span className="font-mono text-sm font-semibold">{dp.vehiclePlate}</span>
                          </div>
                        )}
                        {dp.licenseNumber && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm opacity-70">Permis</span>
                            <span className="font-mono text-sm">{dp.licenseNumber}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Balance */}
                    {dp.currentBalance !== undefined && (
                      <div className="mb-4 p-3 bg-primary/10 rounded-lg">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold">Solde actuel</span>
                          <span className="text-lg font-bold text-primary">
                            {dp.currentBalance.toLocaleString('fr-FR')} FCFA
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Stats for Selected Date */}
                    <div className="divider my-2"></div>
                    <div className="space-y-2">
                      <div className="text-xs font-semibold opacity-70 mb-2">
                        Statistiques du {new Date(selectedDate).toLocaleDateString('fr-FR')}
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="flex items-center justify-between p-2 bg-base-200 rounded">
                          <span className="opacity-70">Commandes</span>
                          <span className="font-bold">{dpStats.totalOrders}</span>
                        </div>
                        <div className="flex items-center justify-between p-2 bg-base-200 rounded">
                          <span className="opacity-70">Livrées</span>
                          <span className="font-bold text-success">{dpStats.completedOrders}</span>
                        </div>
                        <div className="flex items-center justify-between p-2 bg-base-200 rounded">
                          <span className="opacity-70">En cours</span>
                          <span className="font-bold text-warning">{dpStats.pendingOrders}</span>
                        </div>
                        <div className="flex items-center justify-between p-2 bg-base-200 rounded">
                          <span className="opacity-70">Recette</span>
                          <span className="font-bold text-primary">
                            {dpStats.totalRevenue.toLocaleString('fr-FR')} FCFA
                          </span>
                        </div>
                      </div>

                      {dpStats.totalRevenue > 0 && (
                        <div className="mt-3 space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="opacity-70">Payé</span>
                            <span className="text-success font-semibold">
                              {dpStats.paidAmount.toLocaleString('fr-FR')} FCFA
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="opacity-70">Impayé</span>
                            <span className="text-warning font-semibold">
                              {dpStats.unpaidAmount.toLocaleString('fr-FR')} FCFA
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Contact Info */}
                    <div className="divider my-2"></div>
                    <div className="space-y-1 text-xs">
                      {dp.email && (
                        <div className="flex items-center gap-2 opacity-70">
                          <Mail className="w-3 h-3" />
                          {dp.email}
                        </div>
                      )}
                      <div className="flex items-center gap-2 opacity-70">
                        <Calendar className="w-3 h-3" />
                        Ajouté le {new Date(dp.createdAt).toLocaleDateString('fr-FR')}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Wrapper>
  )
}

