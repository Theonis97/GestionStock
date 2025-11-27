"use client"
import React, { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import Link from 'next/link'
import { 
  CreditCard, Package, Users, DollarSign, TrendingUp, 
  Clock, CheckCircle, XCircle, AlertTriangle, Calendar,
  Download, Printer, Eye, Lock, ArrowRight, Info, Building2
} from 'lucide-react'

interface DeliveryPersonStats {
  deliveryPerson: {
    _id: string
    firstName: string
    lastName: string
    phone: string
    currentBalance?: number
  }
  totalOrders: number
  completedOrders: number
  pendingOrders: number
  cancelledOrders: number
  totalAmount: number
  paidAmount: number
  unpaidAmount: number
  totalCommission?: number
  isClosed?: boolean
  closure?: {
    closedAt: string
    cashCollected: number
    difference: number
    balanceEncaisse?: number
    balanceRemaining?: number
    totalCommission?: number
  } | null
}

interface BoutiqueCash {
  boutique: {
    _id: string
    name: string
    address: string
    phone: string
  }
  totalOrders: number
  totalAmount: number
  paidAmount: number
  unpaidAmount: number
  totalCashCollected: number
  difference: number
  deliveryPersons: Array<{
    deliveryPerson: {
      _id: string
      firstName: string
      lastName: string
      phone: string
    }
    totalOrders: number
    totalAmount: number
    paidAmount: number
    unpaidAmount: number
    isClosed: boolean
    closure: {
      closedAt: string
      cashCollected: number
      difference: number
    } | null
  }>
  closedDeliveryPersons: number
  totalDeliveryPersons: number
}

export default function CaissiereDashboardNew() {
  const { user, authenticatedFetch } = useAuth()
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [historyPreset, setHistoryPreset] = useState<'day' | 'week' | 'month' | 'year'>('day')
  const [stats, setStats] = useState<any>(null)
  const [boutiqueCash, setBoutiqueCash] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showClosureModal, setShowClosureModal] = useState(false)
  const [selectedDeliveryPerson, setSelectedDeliveryPerson] = useState<any>(null)
  const [cashCollected, setCashCollected] = useState('')
  const [closureNotes, setClosureNotes] = useState('')
  const [closuresHistory, setClosuresHistory] = useState<any[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState<string | null>(null)

  // Charger les statistiques
  const fetchStats = async () => {
    if (!user) {
      console.warn('⚠️ fetchStats: Utilisateur non défini')
      return
    }
    
    if (!authenticatedFetch) {
      console.error('❌ fetchStats: authenticatedFetch non disponible')
      setLoading(false)
      return
    }
    
    console.log('🔄 fetchStats démarré:', {
      userRole: user.role,
      userEmail: user.email,
      boutiqueId: user.boutiqueId,
      selectedDate
    })
    
    try {
      setLoading(true)
      const url = `/api/caissiere/delivery-persons/stats?date=${selectedDate}`
      console.log('📡 Appel API:', url)
      
      const response = await authenticatedFetch(url)
      console.log('📥 Réponse reçue:', response.status, response.statusText)
      
      if (response.ok) {
        const data = await response.json()
        console.log('📊 Stats reçues:', data)
        console.log('📊 Nombre de livreurs:', data.deliveryPersonsStats?.length || 0)
        console.log('📊 Stats globales:', data.globalStats)
        setStats(data)
      } else {
        let errorData
        try {
          errorData = await response.json()
        } catch {
          errorData = { error: `Erreur HTTP ${response.status}: ${response.statusText}` }
        }
        console.error('❌ Erreur API stats:', response.status)
        console.error('❌ Détails erreur:', errorData)
        console.error('❌ Status:', response.status, response.statusText)
        
        // Afficher un message d'erreur à l'utilisateur
        if (response.status === 401) {
          console.error('❌ Erreur d\'authentification - Vérifiez votre session')
        } else if (response.status === 403) {
          console.error('❌ Accès refusé - Vérifiez vos permissions')
        } else if (response.status === 500) {
          console.error('❌ Erreur serveur - Vérifiez les logs du serveur')
        }
      }
    } catch (error: any) {
      console.error('❌ Erreur lors du chargement des stats:', error)
      console.error('❌ Message:', error.message)
      console.error('❌ Stack:', error.stack)
    } finally {
      setLoading(false)
    }
  }

  // Charger les caisses des boutiques
  const fetchBoutiqueCash = async () => {
    if (!user) return
    
    try {
      const response = await authenticatedFetch(`/api/caissiere/boutiques/cash?date=${selectedDate}`)
      if (response.ok) {
        const data = await response.json()
        console.log('💰 Données caisses reçues:', data)
        setBoutiqueCash(data)
      } else {
        const errorData = await response.json().catch(() => ({}))
        console.error('❌ Erreur lors du chargement des caisses:', response.status)
        console.error('Détails:', errorData)
        // Ne pas bloquer l'affichage si cette API échoue
        setBoutiqueCash(null)
      }
    } catch (error: any) {
      console.error('❌ Erreur lors du chargement des caisses:', error)
      console.error('Message:', error.message)
      // Ne pas bloquer l'affichage si cette API échoue
      setBoutiqueCash(null)
    }
  }

  // Charger l'historique des clôtures
  const fetchClosuresHistory = async () => {
    try {
      setHistoryLoading(true)
      setHistoryError(null)
      if (!authenticatedFetch) return
      const historyQuery =
        historyPreset === 'day'
          ? `date=${selectedDate}`
          : `preset=${historyPreset}`

      const response = await authenticatedFetch(`/api/caissiere/delivery-persons/close-day?${historyQuery}`)
      if (response.ok) {
        const data = await response.json()
        setClosuresHistory(data?.closures || [])
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Erreur inconnue' }))
        setHistoryError(errorData.error || 'Erreur lors du chargement')
        setClosuresHistory([])
      }
    } catch (error: any) {
      console.error('Erreur chargement historique clôtures:', error)
      setHistoryError(error.message || 'Erreur lors du chargement')
      setClosuresHistory([])
    } finally {
      setHistoryLoading(false)
    }
  }

  useEffect(() => {
    if (user?.email && authenticatedFetch) {
      fetchStats()
      fetchBoutiqueCash()
    }
  }, [user?.email, selectedDate, authenticatedFetch])

  useEffect(() => {
    if (user?.email && authenticatedFetch) {
      fetchClosuresHistory()
    }
  }, [user?.email, selectedDate, historyPreset, authenticatedFetch])


  // Clôturer la journée d'un livreur
  const handleClosureSubmit = async () => {
    if (!selectedDeliveryPerson || !cashCollected) {
      alert('Veuillez saisir le montant collecté')
      return
    }

    if (!authenticatedFetch) {
      alert('❌ Erreur: Session expirée. Veuillez vous reconnecter.')
      return
    }

    try {
      const response = await authenticatedFetch('/api/caissiere/delivery-persons/close-day', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deliveryPersonId: selectedDeliveryPerson.deliveryPerson._id,
          date: selectedDate,
          cashCollected: parseFloat(cashCollected),
          notes: closureNotes
        })
      })

      if (response.ok) {
        alert('✅ Journée clôturée avec succès !')
        setShowClosureModal(false)
        setCashCollected('')
        setClosureNotes('')
        setSelectedDeliveryPerson(null)
        // Attendre un peu puis recharger les données pour s'assurer que les changements sont bien pris en compte
        setTimeout(() => {
          fetchStats()
          fetchBoutiqueCash()
        }, 500)
      } else {
        const data = await response.json()
        alert(`❌ Erreur: ${data.error || 'Erreur lors de la clôture'}`)
      }
    } catch (error) {
      console.error('Erreur:', error)
      alert('❌ Erreur lors de la clôture')
    }
  }

  // Clôture maintenant toujours possible (pas de restriction horaire pour les tests)
  const canClose = () => {
    return true // La caissière peut clôturer à tout moment
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading loading-spinner loading-lg"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header avec sélection de date */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Dashboard Caissière</h1>
          <p className="text-base-content/70">Suivi des livreurs et des caisses</p>
        </div>
        <div className="flex items-center gap-4">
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
      </div>

      {/* Liens rapides */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/cashier/my-payments">
          <div className="card bg-gradient-to-r from-success to-success/80 text-white hover:shadow-xl transition-all cursor-pointer">
            <div className="card-body">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="card-title">💰 Paiements</h3>
                  <p className="opacity-90">Tous les paiements des livreurs</p>
                </div>
                <ArrowRight className="w-6 h-6" />
              </div>
            </div>
          </div>
        </Link>

        <Link href="/cashier/validate-deliveries">
          <div className="card bg-gradient-to-r from-primary to-primary/80 text-white hover:shadow-xl transition-all cursor-pointer">
            <div className="card-body">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="card-title">✅ Livraisons</h3>
                  <p className="opacity-90">Valider les livraisons</p>
                </div>
                <ArrowRight className="w-6 h-6" />
              </div>
            </div>
          </div>
        </Link>

        <Link href="/cashier/my-sessions">
          <div className="card bg-gradient-to-r from-info to-info/80 text-white hover:shadow-xl transition-all cursor-pointer">
            <div className="card-body">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="card-title">🕐 Sessions</h3>
                  <p className="opacity-90">Mes sessions de caisse</p>
                </div>
                <ArrowRight className="w-6 h-6" />
              </div>
            </div>
          </div>
        </Link>
      </div>

      {/* Stats globales */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="stat bg-base-100 shadow rounded-lg">
            <div className="stat-figure text-primary">
              <Users className="w-8 h-8" />
            </div>
            <div className="stat-title">Livreurs actifs</div>
            <div className="stat-value text-primary">{stats.globalStats.totalDeliveryPersons}</div>
            <div className="stat-desc">
              {stats.globalStats.totalOrders} commandes
              {stats.globalStats.closedDeliveryPersons !== undefined && (
                <> | {stats.globalStats.closedDeliveryPersons} clôturé{stats.globalStats.closedDeliveryPersons > 1 ? 's' : ''}</>
              )}
            </div>
          </div>

          <div className="stat bg-base-100 shadow rounded-lg">
            <div className="stat-figure text-success">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div className="stat-title">Commandes livrées</div>
            <div className="stat-value text-success">
              {stats.dayStats?.completedOrders ?? stats.globalStats.completedOrders}
            </div>
            <div className="stat-desc">
              {stats.dayStats?.completedOrders !== undefined 
                ? `du jour (${new Date(selectedDate).toLocaleDateString('fr-FR')})`
                : `sur ${stats.globalStats.totalOrders} total`}
            </div>
          </div>

          <div className="stat bg-base-100 shadow rounded-lg">
            <div className="stat-figure text-info">
              <DollarSign className="w-8 h-8" />
            </div>
            <div className="stat-title">Ventes totales</div>
            <div className="stat-value text-info">{stats.globalStats.totalAmount.toLocaleString()} FCFA</div>
            <div className="stat-desc">
              Encaissé: {stats.globalStats.paidAmount.toLocaleString()} FCFA
            </div>
          </div>

          <div className="stat bg-base-100 shadow rounded-lg">
            <div className="stat-figure text-success">
              <DollarSign className="w-8 h-8" />
            </div>
            <div className="stat-title">Gains encaissés</div>
            <div className="stat-value text-success">
              {(stats.dayStats?.cashCollected || 0).toLocaleString()} FCFA
            </div>
            <div className="stat-desc">
              Jour: {(stats.dayStats?.cashCollected || 0).toLocaleString()} FCFA | 
              Mois: {(stats.monthStats?.cashCollected || 0).toLocaleString()} FCFA
            </div>
          </div>

          <div className="stat bg-base-100 shadow rounded-lg">
            <div className="stat-figure text-warning">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <div className="stat-title">Impayés</div>
            <div className="stat-value text-warning">{stats.globalStats.unpaidAmount.toLocaleString()} FCFA</div>
            <div className="stat-desc">
              {stats.globalStats.pendingOrders} commandes en attente
            </div>
          </div>
        </div>
      )}

      {/* Vue Admin: Toutes les boutiques */}
      {user?.role === 'ADMIN' && boutiqueCash && (
        <div className="card bg-base-100 shadow-xl">
          <div className="card-body">
            <h2 className="card-title text-2xl mb-4">
              <Package className="w-6 h-6" />
              Caisses par Boutique
            </h2>

            <div className="space-y-4">
              {boutiqueCash.boutiques.map((boutique: BoutiqueCash) => (
                <div key={boutique.boutique._id} className="collapse collapse-arrow bg-base-200">
                  <input type="radio" name="boutique-accordion" />
                  <div className="collapse-title text-xl font-medium">
                    <div className="flex justify-between items-center">
                      <div>
                        <span>{boutique.boutique.name}</span>
                        <span className="badge badge-sm ml-2">
                          {boutique.closedDeliveryPersons}/{boutique.totalDeliveryPersons} clôturés
                        </span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-base-content/70">Caisse totale</div>
                        <div className="text-lg font-bold">{boutique.totalCashCollected.toLocaleString()} FCFA</div>
                      </div>
                    </div>
                  </div>
                  <div className="collapse-content">
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div className="stat bg-base-100 rounded-lg p-4">
                        <div className="stat-title">Commandes</div>
                        <div className="stat-value text-sm">{boutique.totalOrders}</div>
                      </div>
                      <div className="stat bg-base-100 rounded-lg p-4">
                        <div className="stat-title">Ventes</div>
                        <div className="stat-value text-sm">{boutique.totalAmount.toLocaleString()} FCFA</div>
                      </div>
                      <div className="stat bg-base-100 rounded-lg p-4">
                        <div className="stat-title">Différence</div>
                        <div className={`stat-value text-sm ${boutique.difference >= 0 ? 'text-success' : 'text-error'}`}>
                          {boutique.difference.toLocaleString()} FCFA
                        </div>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="table table-zebra">
                        <thead>
                          <tr>
                            <th>Livreur</th>
                            <th>Commandes</th>
                            <th>Ventes</th>
                            <th>Encaissé</th>
                            <th>Impayé</th>
                            <th>Cash collecté</th>
                            <th>Statut</th>
                          </tr>
                        </thead>
                        <tbody>
                          {boutique.deliveryPersons.map((dp) => (
                            <tr key={dp.deliveryPerson._id}>
                              <td>
                                <div className="font-bold">{dp.deliveryPerson.firstName} {dp.deliveryPerson.lastName}</div>
                                <div className="text-sm opacity-50">{dp.deliveryPerson.phone}</div>
                              </td>
                              <td>{dp.totalOrders}</td>
                              <td>{dp.totalAmount.toLocaleString()} FCFA</td>
                              <td className="text-success">{dp.paidAmount.toLocaleString()} FCFA</td>
                              <td className="text-warning">{dp.unpaidAmount.toLocaleString()} FCFA</td>
                              <td className="font-bold">
                                {dp.closure ? `${dp.closure.cashCollected.toLocaleString()} FCFA` : '-'}
                              </td>
                              <td>
                                {dp.isClosed ? (
                                  <div className="badge badge-success gap-2">
                                    <Lock className="w-3 h-3" />
                                    Clôturé
                                  </div>
                                ) : (
                                  <div className="badge badge-warning gap-2">
                                    <Clock className="w-3 h-3" />
                                    En cours
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Vue Caissière de boutique: Ses livreurs */}
      {user?.role === 'CAISSIERE_BOUTIQUE' && (
        <div className="card bg-base-100 shadow-xl">
          <div className="card-body">
            <div className="flex justify-between items-center mb-4">
              <h2 className="card-title text-2xl">
                <Users className="w-6 h-6" />
                Livreurs de votre boutique
              </h2>
              {user.boutiqueId && (
                <div className="text-sm text-base-content/70 flex items-center gap-2">
                  <Building2 className="w-4 h-4" />
                  Boutique ID: {user.boutiqueId}
                </div>
              )}
            </div>

            {!user.boutiqueId && (
              <div className="alert alert-warning">
                <AlertTriangle className="w-5 h-5" />
                <div>
                  <h3 className="font-bold">Boutique non définie</h3>
                  <div className="text-sm">Votre compte n'est pas associé à une boutique. Veuillez contacter un administrateur.</div>
                </div>
              </div>
            )}

            {loading ? (
              <div className="flex justify-center py-8">
                <span className="loading loading-spinner loading-lg"></span>
              </div>
            ) : !stats ? (
              <div className="alert alert-info">
                <Info className="w-5 h-5" />
                <div>
                  <h3 className="font-bold">Chargement des données...</h3>
                  <div className="text-sm">Veuillez patienter pendant le chargement des statistiques.</div>
                </div>
              </div>
            ) : !stats.deliveryPersonsStats || stats.deliveryPersonsStats.length === 0 ? (
              <div className="alert alert-info">
                <Info className="w-5 h-5" />
                <div className="w-full">
                  <h3 className="font-bold">Aucune activité pour cette date</h3>
                  <div className="text-sm">
                    <p className="mb-3">Aucune commande créée, livrée ou payée le {new Date(selectedDate).toLocaleDateString('fr-FR')}.</p>
                    
                    <div className="bg-base-200 p-3 rounded-lg space-y-2">
                      <p className="font-semibold">💡 Solutions possibles :</p>
                      <ul className="list-disc list-inside space-y-1 text-xs">
                        <li>Sélectionnez une autre date dans le calendrier ci-dessus</li>
                        <li>Vérifiez que des commandes ont été créées aujourd'hui</li>
                        <li>Consultez "Mes Livreurs" dans la sidebar pour voir tous vos livreurs</li>
                      </ul>
                    </div>

                    {user.boutiqueId && (
                      <div className="mt-3 text-xs opacity-70">
                        <p>🏪 Boutique ID: <code className="font-mono bg-base-300 px-1 rounded">{user.boutiqueId}</code></p>
                        <p className="mt-1">Les statistiques affichent les commandes avec votre boutique ID.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table table-zebra">
                  <thead>
                    <tr>
                      <th>Livreur</th>
                      <th>Commandes</th>
                      <th className="text-center">Livrées</th>
                      <th className="text-center">En cours</th>
                      <th className="text-right">Ventes</th>
                      <th className="text-right">Encaissé</th>
                      <th className="text-right">Impayé</th>
                      <th className="text-right">💵 Solde</th>
                      <th className="text-right">💰 Commissions</th>
                      <th className="text-center">Statut</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.deliveryPersonsStats.map((dpStats: DeliveryPersonStats) => {
                      const closureCompletedOrders = dpStats.closure?.completedOrders || 0
                      const hasNewDeliveries = dpStats.completedOrders > closureCompletedOrders
                      const isClosedToday = dpStats.closure?.closedAt
                        ? new Date(dpStats.closure.closedAt).toISOString().split('T')[0] === selectedDate
                        : false
                      const hasCompletedOrders = dpStats.completedOrders > 0
                      const disableClosure = !canClose() || !hasCompletedOrders || (isClosedToday && !hasNewDeliveries)

                      return (
                    <tr key={dpStats.deliveryPerson._id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="avatar placeholder">
                            <div className="bg-neutral text-neutral-content rounded-full w-12">
                              <span className="text-xl">
                                {dpStats.deliveryPerson.firstName[0]}{dpStats.deliveryPerson.lastName[0]}
                              </span>
                            </div>
                          </div>
                          <div>
                            <div className="font-bold">
                              {dpStats.deliveryPerson.firstName} {dpStats.deliveryPerson.lastName}
                            </div>
                            <div className="text-sm opacity-50">{dpStats.deliveryPerson.phone}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="badge badge-lg">{dpStats.totalOrders}</div>
                      </td>
                      <td className="text-center">
                        <div className="badge badge-success">{dpStats.completedOrders}</div>
                      </td>
                      <td className="text-center">
                        <div className="badge badge-warning">{dpStats.pendingOrders}</div>
                      </td>
                      <td className="text-right font-bold">{dpStats.totalAmount.toLocaleString()} FCFA</td>
                      <td className="text-right text-success font-semibold">{dpStats.paidAmount.toLocaleString()} FCFA</td>
                      <td className="text-right text-warning font-semibold">{dpStats.unpaidAmount.toLocaleString()} FCFA</td>
                      <td className="text-right">
                        <div className="badge badge-lg badge-info font-bold">
                          {(dpStats.deliveryPerson.currentBalance || 0).toLocaleString()} FCFA
                        </div>
                      </td>
                      <td className="text-right">
                        <div className="badge badge-lg badge-secondary font-bold">
                          {((dpStats as any).totalCommission || 0).toLocaleString()} FCFA
                        </div>
                      </td>
                      <td className="text-center">
                        {isClosedToday && !hasNewDeliveries ? (
                          <div className="badge badge-success gap-2">
                            <Lock className="w-3 h-3" />
                            Clôturé
                          </div>
                        ) : (
                          <div className="badge badge-warning gap-2">
                            <Clock className="w-3 h-3" />
                            En cours
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="flex gap-2">
                          <button 
                            className="btn btn-sm btn-info"
                            onClick={() => window.location.href = `/caissiere/delivery-persons/${dpStats.deliveryPerson._id}`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button 
                            className="btn btn-sm btn-success"
                            onClick={() => {
                              const totalCommission = (dpStats as any).totalCommission || 0
                              const amountToDeposit = Math.max(0, dpStats.totalAmount - totalCommission)
                              setSelectedDeliveryPerson({ ...dpStats, totalCommission })
                              setCashCollected(amountToDeposit.toString())
                              setShowClosureModal(true)
                            }}
                            disabled={disableClosure}
                            title={
                              !hasCompletedOrders
                                ? 'Aucune livraison complétée pour cette date'
                                : isClosedToday && !hasNewDeliveries
                                  ? 'Journée déjà clôturée (aucune nouvelle livraison)'
                                  : 'Clôturer la journée'
                            }
                          >
                            <Lock className="w-4 h-4" />
                            Clôturer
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
      )}

      {/* Historique des encaissements */}
      <div className="card bg-base-100 shadow-xl">
        <div className="card-body">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <h2 className="card-title text-2xl">
                <DollarSign className="w-6 h-6" />
                Historique des ventes encaissées
              </h2>
              <div className="flex items-center gap-2 flex-wrap">
                {/* Navigation par date pour le mode jour */}
                {historyPreset === 'day' && (
                  <div className="flex items-center gap-2">
                    <button
                      className="btn btn-sm btn-ghost"
                      onClick={() => {
                        const date = new Date(selectedDate)
                        date.setDate(date.getDate() - 1)
                        setSelectedDate(date.toISOString().split('T')[0])
                      }}
                      title="Jour précédent"
                    >
                      ←
                    </button>
                    <input
                      type="date"
                      className="input input-sm input-bordered"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      max={new Date().toISOString().split('T')[0]}
                    />
                    <button
                      className="btn btn-sm btn-ghost"
                      onClick={() => {
                        const date = new Date(selectedDate)
                        const today = new Date()
                        if (date < today) {
                          date.setDate(date.getDate() + 1)
                          setSelectedDate(date.toISOString().split('T')[0])
                        }
                      }}
                      disabled={selectedDate >= new Date().toISOString().split('T')[0]}
                      title="Jour suivant"
                    >
                      →
                    </button>
                    <button
                      className="btn btn-sm btn-ghost"
                      onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
                      title="Aujourd'hui"
                    >
                      Aujourd'hui
                    </button>
                  </div>
                )}
                <div className="join">
                  <button
                    className={`btn btn-sm join-item ${historyPreset === 'day' ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setHistoryPreset('day')}
                  >
                    Jour
                  </button>
                  <button
                    className={`btn btn-sm join-item ${historyPreset === 'week' ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setHistoryPreset('week')}
                  >
                    Semaine
                  </button>
                  <button
                    className={`btn btn-sm join-item ${historyPreset === 'month' ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setHistoryPreset('month')}
                  >
                    Mois
                  </button>
                  <button
                    className={`btn btn-sm join-item ${historyPreset === 'year' ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setHistoryPreset('year')}
                  >
                    Année
                  </button>
                </div>
              </div>
            </div>
            <p className="text-sm text-base-content/70">
              Période affichée :
              <span className="font-semibold ml-1">
                {historyPreset === 'day' && new Date(selectedDate).toLocaleDateString('fr-FR', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}
                {historyPreset === 'week' && ' 7 derniers jours'}
                {historyPreset === 'month' && ' depuis le 1ᵉʳ du mois'}
                {historyPreset === 'year' && ' depuis le 1ᵉʳ janvier'}
              </span>
            </p>
          </div>

          {historyLoading ? (
            <div className="flex justify-center py-6">
              <span className="loading loading-spinner loading-lg"></span>
            </div>
          ) : closuresHistory.length === 0 ? (
            <div className="alert alert-info">
              <Info className="w-5 h-5" />
              <div>
                <h3 className="font-bold">Aucune clôture trouvée</h3>
                <p className="text-sm">
                  Aucune vente encaissée n'a été enregistrée sur cette période.
                  {historyError && (
                    <span className="block text-xs mt-2 text-warning">Détail : {historyError}</span>
                  )}
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Résumé global */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="stat bg-base-200 rounded-lg">
                  <div className="stat-title">Total clôtures</div>
                  <div className="stat-value text-2xl">{closuresHistory.length}</div>
                </div>
                <div className="stat bg-success text-success-content rounded-lg">
                  <div className="stat-title">Total encaissé</div>
                  <div className="stat-value text-2xl">
                    {closuresHistory.reduce((sum, c) => sum + (c.cashCollected || 0), 0).toLocaleString('fr-FR')} FCFA
                  </div>
                </div>
                <div className="stat bg-secondary text-secondary-content rounded-lg">
                  <div className="stat-title">Total commissions</div>
                  <div className="stat-value text-2xl">
                    {closuresHistory.reduce((sum, c) => sum + (c.totalCommission || 0), 0).toLocaleString('fr-FR')} FCFA
                  </div>
                </div>
                <div className="stat bg-base-200 rounded-lg">
                  <div className="stat-title">Total commandes</div>
                  <div className="stat-value text-2xl">
                    {closuresHistory.reduce((sum, c) => sum + (c.totalOrders || 0), 0)}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="table table-zebra">
                  <thead>
                    <tr>
                      <th>Date & Heure</th>
                      <th>Livreur</th>
                      <th className="text-right">Commandes</th>
                      <th className="text-right">Montant encaissé (déclaré)</th>
                      <th className="text-right">Montant attendu</th>
                      <th className="text-right">Commissions</th>
                      <th className="text-right">Différence</th>
                      <th>Clôturé par</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {closuresHistory.map((closure) => (
                      <tr key={closure._id}>
                        <td>
                          <div className="font-semibold">
                            {new Date(closure.date).toLocaleDateString('fr-FR')}
                          </div>
                          <div className="text-xs text-base-content/60">
                            {closure.closedAt ? new Date(closure.closedAt).toLocaleTimeString('fr-FR', { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            }) : '-'}
                          </div>
                        </td>
                        <td>
                          <div className="font-semibold">
                            {closure.deliveryPerson?.firstName} {closure.deliveryPerson?.lastName}
                          </div>
                          {closure.deliveryPerson?.phone && (
                            <div className="text-xs text-base-content/60">
                              {closure.deliveryPerson.phone}
                            </div>
                          )}
                        </td>
                        <td className="text-right">
                          <span className="badge badge-info">
                            {closure.totalOrders || 0}
                          </span>
                        </td>
                        <td className="text-right text-success font-bold">
                          {closure.cashCollected?.toLocaleString('fr-FR')} FCFA
                        </td>
                        <td className="text-right font-semibold">
                          {closure.balanceEncaisse?.toLocaleString('fr-FR')} FCFA
                        </td>
                        <td className="text-right text-secondary font-semibold">
                          {(closure.totalCommission || 0).toLocaleString('fr-FR')} FCFA
                        </td>
                        <td className={`text-right font-semibold ${closure.difference >= 0 ? 'text-success' : 'text-error'}`}>
                          {closure.difference?.toLocaleString('fr-FR')} FCFA
                        </td>
                        <td className="text-sm">
                          {closure.closedBy ? (
                            <div>
                              {closure.closedBy.firstName} {closure.closedBy.lastName}
                            </div>
                          ) : '-'}
                        </td>
                        <td className="text-sm max-w-xs truncate" title={closure.notes || ''}>
                          {closure.notes || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modal de clôture */}
      {showClosureModal && selectedDeliveryPerson && (
        <dialog open className="modal">
          <div className="modal-box max-w-2xl">
            <h3 className="font-bold text-lg mb-4">
              Clôturer la journée de {selectedDeliveryPerson.deliveryPerson.firstName} {selectedDeliveryPerson.deliveryPerson.lastName}
            </h3>

            <div className="space-y-4">
              {/* Alerte Solde */}
              <div className="alert alert-info">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                <div>
                  <div className="font-bold">Solde actuel du livreur</div>
                  <div className="text-xl font-bold">{(selectedDeliveryPerson.deliveryPerson.currentBalance || 0).toLocaleString()} FCFA</div>
                  <div className="text-sm">Ce solde sera remis à zéro après la clôture</div>
                </div>
              </div>

              {/* Résumé */}
              <div className="grid grid-cols-2 gap-4">
                <div className="stat bg-base-200 rounded-lg">
                  <div className="stat-title">Commandes livrées</div>
                  <div className="stat-value text-2xl">{selectedDeliveryPerson.completedOrders}</div>
                </div>
                <div className="stat bg-base-200 rounded-lg">
                  <div className="stat-title">Ventes totales</div>
                  <div className="stat-value text-2xl">{selectedDeliveryPerson.totalAmount.toLocaleString()} FCFA</div>
                </div>
                <div className="stat bg-success text-success-content rounded-lg">
                  <div className="stat-title">Montant encaissé</div>
                  <div className="stat-value text-2xl">{selectedDeliveryPerson.paidAmount.toLocaleString()} FCFA</div>
                </div>
                <div className="stat bg-warning text-warning-content rounded-lg">
                  <div className="stat-title">Impayé</div>
                  <div className="stat-value text-2xl">{selectedDeliveryPerson.unpaidAmount.toLocaleString()} FCFA</div>
                </div>
                <div className="stat bg-secondary text-secondary-content rounded-lg col-span-2">
                  <div className="stat-title">💰 Commissions gagnées par le livreur</div>
                  <div className="stat-value text-2xl">
                    {(selectedDeliveryPerson.totalCommission || 0).toLocaleString()} FCFA
                  </div>
                  <div className="stat-desc">
                    Montant à déposer en caisse: {(selectedDeliveryPerson.totalAmount - (selectedDeliveryPerson.totalCommission || 0)).toLocaleString()} FCFA
                  </div>
                </div>
              </div>

              {/* Saisie du cash collecté */}
              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Montant en cash collecté *</span>
                </label>
                <input
                  type="number"
                  className="input input-bordered input-lg"
                  placeholder="Ex: 45000"
                  value={cashCollected}
                  onChange={(e) => setCashCollected(e.target.value)}
                  min="0"
                  step="100"
                />
                {cashCollected && (
                  <label className="label">
                    <span className={`label-text-alt ${
                      parseFloat(cashCollected) - (selectedDeliveryPerson.totalAmount - (selectedDeliveryPerson.totalCommission || 0)) >= 0 
                        ? 'text-success' 
                        : 'text-error'
                    }`}>
                      Différence: {(parseFloat(cashCollected) - (selectedDeliveryPerson.totalAmount - (selectedDeliveryPerson.totalCommission || 0))).toLocaleString()} FCFA
                    </span>
                  </label>
                )}
              </div>

              {/* Notes */}
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Notes (optionnel)</span>
                </label>
                <textarea
                  className="textarea textarea-bordered h-24"
                  placeholder="Remarques ou observations..."
                  value={closureNotes}
                  onChange={(e) => setClosureNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="modal-action">
              <button 
                className="btn"
                onClick={() => {
                  setShowClosureModal(false)
                  setCashCollected('')
                  setClosureNotes('')
                  setSelectedDeliveryPerson(null)
                }}
              >
                Annuler
              </button>
              <button 
                className="btn btn-success"
                onClick={handleClosureSubmit}
                disabled={!cashCollected}
              >
                <Lock className="w-4 h-4" />
                Clôturer la journée
              </button>
            </div>
          </div>
          <form method="dialog" className="modal-backdrop">
            <button onClick={() => setShowClosureModal(false)}>close</button>
          </form>
        </dialog>
      )}
    </div>
  )
}

