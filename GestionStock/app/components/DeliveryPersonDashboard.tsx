"use client"
import React, { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext';
import { Truck, MapPin, Clock, CheckCircle, AlertCircle, Package, AlertTriangle, TrendingUp, DollarSign, Calendar, Info } from 'lucide-react';
import { toast } from 'react-toastify';
import { calculateCommissionsForOrders } from '@/lib/commission';

interface DeliveryStats {
  pendingDeliveries: number
  completedDeliveries: number
  totalDeliveries: number
  assignedBoutiques: number
  totalOrders: number
  pendingOrders: number
  inTransitOrders: number
  totalStockItems: number
  lowStockItems: number
  dailyRevenue: number // Gains non encore encaissés du jour
  dailyDeliveries: number
  currentBalance: number
  totalPaidToBoutique: number // Total des gains versés à la boutique
}

interface Order {
  _id: string
  orderNumber: string
  status: string
  totalAmount: number
  clientId?: string | any
  client?: {
    _id?: string | any
    firstName: string
    lastName: string
    phone: string
    address?: string
  }
  boutique?: {
    _id: string
    name: string
    address?: string
  }
  deliveryAddress?: string
  items?: any[]
  notes?: string
  createdAt: string
}

const DeliveryPersonDashboard = () => {
  const { user, authenticatedFetch } = useAuth()
  const [stats, setStats] = useState<DeliveryStats>({
    pendingDeliveries: 0,
    completedDeliveries: 0,
    totalDeliveries: 0,
    assignedBoutiques: 0,
    totalOrders: 0,
    pendingOrders: 0,
    inTransitOrders: 0,
    totalStockItems: 0,
    lowStockItems: 0,
    dailyRevenue: 0,
    dailyDeliveries: 0,
    currentBalance: 0,
    totalPaidToBoutique: 0
  })
  const [pendingOrders, setPendingOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [historyPreset, setHistoryPreset] = useState<'all' | 'day' | 'week' | 'month' | 'year'>('all')
  const [paymentsToBoutique, setPaymentsToBoutique] = useState<any[]>([])
  const [paymentsLoading, setPaymentsLoading] = useState(false)
  const [totalCommissions, setTotalCommissions] = useState(0)
  const [commissionPreset, setCommissionPreset] = useState<'day' | 'week' | 'month' | 'year'>('day')
  const [paidPreset, setPaidPreset] = useState<'day' | 'week' | 'month' | 'year'>('day')
  const [filteredCommissions, setFilteredCommissions] = useState(0)
  const [filteredPaidToBoutique, setFilteredPaidToBoutique] = useState(0)

  const fetchDashboardData = async () => {
    if (!authenticatedFetch) {
      console.error('authenticatedFetch non disponible')
      setLoading(false)
      return
    }
    
    try {
      if (!user?._id) {
        console.log('⏳ User ID not available')
        setLoading(false)
        return
      }

      // Récupérer les commandes assignées au livreur (toutes) avec authenticatedFetch
      const ordersRes = await authenticatedFetch(`/api/orders?assignedToId=${user._id}`)
      const ordersData = ordersRes.ok ? await ordersRes.json() : { orders: [] }
      const orders: Order[] = ordersData.orders || []

      // Récupérer les commandes de la journée pour les stats quotidiennes
      // Pour les gains du jour, on s'intéresse aux commandes LIVRÉES aujourd'hui (deliveredAt)
      // pas aux commandes créées aujourd'hui (createdAt)
      const startOfDay = new Date(selectedDate)
      startOfDay.setHours(0, 0, 0, 0)
      const endOfDay = new Date(selectedDate)
      endOfDay.setHours(23, 59, 59, 999)

      const dailyOrders = orders.filter((order) => {
        // Pour les commandes livrées, utiliser deliveredAt si disponible
        // Sinon, utiliser createdAt comme fallback
        const orderDate = order.deliveredAt 
          ? new Date(order.deliveredAt) 
          : new Date(order.createdAt)
        return orderDate >= startOfDay && orderDate <= endOfDay
      })

      // Récupérer les clôtures pour la date sélectionnée uniquement (pour vérifier si clôturée)
      const closureCheckRes = await authenticatedFetch(`/api/delivery-persons/${user._id}/payments?date=${selectedDate}&preset=day`)
      const closureCheckData = closureCheckRes.ok ? await closureCheckRes.json() : { payments: [] }
      const paymentsForDate = closureCheckData.payments || []

      // Récupérer tous les paiements pour calculer le total versé à la boutique
      const allPaymentsRes = await authenticatedFetch(`/api/delivery-persons/${user._id}/payments?preset=all`)
      const allPaymentsData = allPaymentsRes.ok ? await allPaymentsRes.json() : { payments: [] }
      const allPayments = allPaymentsData.payments || []

      // Vérifier si la journée sélectionnée a été clôturée
      const closureForSelectedDate = paymentsForDate.find((p: any) => {
        const closureDate = new Date(p.date).toISOString().split('T')[0]
        return closureDate === selectedDate
      })

      // Calculer les stats de la journée
      const deliveredToday = dailyOrders.filter((o) => 
        o.status === 'DELIVERED' || 
        o.status === 'PAID' || 
        o.status === 'CLOSED'
      )
      
      // Revenus du jour = montant total des commandes livrées aujourd'hui qui ne sont pas encore encaissées
      // Si la journée est clôturée, les gains sont déjà versés, donc dailyRevenue = 0
      let dailyRevenue = 0
      if (!closureForSelectedDate) {
        // La journée n'est pas encore clôturée, calculer les gains non encaissés
        // Prendre toutes les commandes DELIVERED de la journée qui n'ont pas encore été payées
        dailyRevenue = deliveredToday
          .filter(o => o.status === 'DELIVERED' && !o.paidAt)
          .reduce((sum, o) => sum + (o.totalAmount || 0), 0)
      }

      // Récupérer les IDs des commandes déjà clôturées (dans toutes les clôtures)
      const closedOrderIds = new Set<string>()
      for (const payment of allPayments) {
        // Les clôtures contiennent les IDs des commandes dans payment.orders si disponible
        // Sinon, on peut déduire qu'une commande est clôturée si elle est dans un paiement
        // Pour l'instant, on se base sur le fait qu'une commande avec paidAt est clôturée
      }

      // Calculer le solde actuel correctement :
      // = Total de TOUTES les commandes DELIVERED (toutes dates) qui n'ont PAS encore été payées (pas de paidAt)
      // Le solde est un cumul de toutes les commandes non clôturées, pas seulement celles du jour sélectionné
      const unpaidDeliveredOrders = orders.filter(o => 
        o.status === 'DELIVERED' && !o.paidAt
      )
      const totalDeliveredAmount = unpaidDeliveredOrders.reduce((sum: number, o: Order) => sum + (o.totalAmount || 0), 0)
      
      // Pour les commissions, on calcule UNIQUEMENT sur les commandes livrées du jour sélectionné qui ne sont PAS encore clôturées
      // Les commissions doivent être à zéro pour un nouveau jour
      const deliveredOrdersForCommissions = dailyOrders.filter(o => 
        (o.status === 'DELIVERED' || o.status === 'PAID' || o.status === 'CLOSED') && !o.paidAt
      )
      const commissionCalculation = calculateCommissionsForOrders(
        deliveredOrdersForCommissions.map(o => ({ 
          totalAmount: o.totalAmount || 0,
          clientId: o.clientId || (o.client?._id ? (typeof o.client._id === 'string' ? o.client._id : o.client._id.toString()) : undefined),
          _id: o._id
        }))
      )
      setTotalCommissions(commissionCalculation.totalCommission)
      
      // Total des gains déjà versés à la boutique (montant déposé en caisse)
      const totalPaidToBoutique = allPayments.reduce((sum: number, p: any) => sum + (p.amount || 0), 0)
      
      // Le solde actuel = total des commandes DELIVERED non clôturées
      // Après clôture, ce solde devrait être 0 car toutes les commandes DELIVERED sont marquées PAID
      const currentBalance = Math.max(0, totalDeliveredAmount)

      console.log('📦 Commandes récupérées pour livreur:', orders.length)
      console.log('📦 Détails des commandes:', orders.map(o => ({
        num: o.orderNumber,
        status: o.status,
        client: o.client?.firstName
      })))

      // Récupérer le stock du livreur avec authenticatedFetch
      const stockRes = await authenticatedFetch(`/api/delivery-persons/${user._id}/stock`)
      const stock = stockRes.ok ? await stockRes.json() : []

      // Statistiques des commandes
      // Commandes en attente = READY, REQUESTED, PREPARING, PICKED_UP, IN_TRANSIT
      const pendingOrdersList = orders.filter((o) => 
        o.status === 'READY' || 
        o.status === 'REQUESTED' || 
        o.status === 'PREPARING' || 
        o.status === 'PICKED_UP' || 
        o.status === 'IN_TRANSIT'
      )
      
      const completedOrders = orders.filter((o) => 
        o.status === 'DELIVERED' || 
        o.status === 'PAID' || 
        o.status === 'CLOSED'
      )
      
      const inTransitOrders = orders.filter((o) => o.status === 'IN_TRANSIT')
      const lowStockItems = stock.filter((s: any) => {
        const available = (s.quantity || 0) - (s.reservedQuantity || 0)
        return available < 5
      })

      // Trouver les boutiques uniques
      const uniqueBoutiques = new Set(orders.map((o) => o.boutique?._id).filter(Boolean))

      console.log('📊 Statistiques calculées:')
      console.log('  - Commandes en attente:', pendingOrdersList.length)
      console.log('  - Commandes complétées:', completedOrders.length)
      console.log('  - Total commandes:', orders.length)

      setStats({
        pendingDeliveries: pendingOrdersList.length,
        completedDeliveries: completedOrders.length,
        totalDeliveries: orders.length,
        assignedBoutiques: uniqueBoutiques.size,
        totalOrders: orders.length,
        pendingOrders: pendingOrdersList.length,
        inTransitOrders: inTransitOrders.length,
        totalStockItems: stock.length,
        lowStockItems: lowStockItems.length,
        dailyRevenue: dailyRevenue, // Gains non encore encaissés du jour
        dailyDeliveries: deliveredToday.length,
        currentBalance, // Cumul des gains en attente d'encaissement
        totalPaidToBoutique // Total des gains versés à la boutique
      })

      // Sauvegarder les commandes en attente pour l'affichage
      setPendingOrders(pendingOrdersList.slice(0, 10)) // Limiter à 10 pour l'affichage

    } catch (error) {
      console.error('❌ Erreur lors du chargement des données:', error)
      toast.error('Erreur lors du chargement des données')
    } finally {
      setLoading(false)
    }
  }

  const handleMarkAsDelivered = async (orderId: string) => {
    if (!authenticatedFetch) {
      toast.error('Session expirée. Veuillez vous reconnecter.')
      return
    }
    
    try {
      const response = await authenticatedFetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          status: 'DELIVERED',
          deliveredAt: new Date().toISOString()
        })
      })

      if (response.ok) {
        toast.success('✅ Commande marquée comme livrée !')
        // Recharger les données
        fetchDashboardData()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors de la mise à jour')
      }
    } catch (error) {
      console.error('Erreur lors de la mise à jour:', error)
      toast.error('Erreur lors de la mise à jour')
    }
  }

  // Charger les paiements avec filtres
  const fetchPayments = async () => {
    if (!user?._id || !authenticatedFetch) return
    
    try {
      setPaymentsLoading(true)
      const queryParams = historyPreset === 'day' 
        ? `date=${selectedDate}&preset=${historyPreset}`
        : `preset=${historyPreset}`
      
      const paymentsRes = await authenticatedFetch(`/api/delivery-persons/${user._id}/payments?${queryParams}`)
      const paymentsData = paymentsRes.ok ? await paymentsRes.json() : { payments: [], totalAmount: 0 }
      const payments = paymentsData.payments || []
      setPaymentsToBoutique(payments)
    } catch (error) {
      console.error('Erreur lors du chargement des paiements:', error)
      setPaymentsToBoutique([])
    } finally {
      setPaymentsLoading(false)
    }
  }

  useEffect(() => {
    if (user?._id && authenticatedFetch) {
      fetchDashboardData()
    }
  }, [user?._id, selectedDate, authenticatedFetch])

  useEffect(() => {
    if (user?._id && authenticatedFetch) {
      fetchPayments()
    }
  }, [user?._id, selectedDate, historyPreset, authenticatedFetch])

  // Calculer les commissions et gains versés selon le filtre
  useEffect(() => {
    const calculateFilteredStats = async () => {
      if (!user?._id || !authenticatedFetch) return

      try {
        // Calculer les commissions selon le filtre
        const commissionQueryParams = commissionPreset === 'day' 
          ? `date=${selectedDate}&preset=${commissionPreset}`
          : `preset=${commissionPreset}`
        
        const commissionPaymentsRes = await authenticatedFetch(`/api/delivery-persons/${user._id}/payments?${commissionQueryParams}`)
        const commissionPaymentsData = commissionPaymentsRes.ok ? await commissionPaymentsRes.json() : { payments: [], totalCommissions: 0 }
        const commissionPayments = commissionPaymentsData.payments || []
        
        // Les commissions sont dans totalCommission de chaque clôture
        const totalCommissionsFiltered = commissionPayments.reduce((sum: number, p: any) => sum + (p.totalCommission || 0), 0)
        setFilteredCommissions(totalCommissionsFiltered)

        // Calculer les gains versés selon le filtre
        const paidQueryParams = paidPreset === 'day' 
          ? `date=${selectedDate}&preset=${paidPreset}`
          : `preset=${paidPreset}`
        
        const paidPaymentsRes = await authenticatedFetch(`/api/delivery-persons/${user._id}/payments?${paidQueryParams}`)
        const paidPaymentsData = paidPaymentsRes.ok ? await paidPaymentsRes.json() : { payments: [], totalAmount: 0 }
        const paidPayments = paidPaymentsData.payments || []
        
        // Les gains versés sont dans amount de chaque paiement
        const totalPaidFiltered = paidPayments.reduce((sum: number, p: any) => sum + (p.amount || 0), 0)
        setFilteredPaidToBoutique(totalPaidFiltered)
      } catch (error) {
        console.error('Erreur lors du calcul des stats filtrées:', error)
      }
    }

    calculateFilteredStats()
  }, [user?._id, selectedDate, commissionPreset, paidPreset, authenticatedFetch])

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
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-primary rounded-lg">
            <Truck className="w-8 h-8 text-primary-content" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Tableau de Bord Livreur</h1>
            <p className="text-base-content/70">Gestion des livraisons</p>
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
            max={new Date().toISOString().split('T')[0]}
          />
        </div>
      </div>

      {/* Stats Quotidiennes - Gains et Livraisons */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <div className="stat bg-gradient-to-r from-success to-success/80 text-white rounded-lg shadow-lg">
          <div className="stat-figure text-white">
            <DollarSign className="w-10 h-10" />
          </div>
          <div className="stat-title text-white/90">Gains du Jour</div>
          <div className="stat-value text-3xl">{stats.dailyRevenue.toLocaleString('fr-FR')} FCFA</div>
          <div className="stat-desc text-white/80">
            Gains non encore encaissés
          </div>
        </div>

        <div className="stat bg-gradient-to-r from-primary to-primary/80 text-white rounded-lg shadow-lg">
          <div className="stat-figure text-white">
            <Truck className="w-10 h-10" />
          </div>
          <div className="stat-title text-white/90">Livraisons du Jour</div>
          <div className="stat-value text-3xl">{stats.dailyDeliveries}</div>
          <div className="stat-desc text-white/80">
            {new Date(selectedDate).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </div>
        </div>

        <div className="stat bg-gradient-to-r from-info to-info/80 text-white rounded-lg shadow-lg">
          <div className="stat-figure text-white">
            <DollarSign className="w-10 h-10" />
          </div>
          <div className="stat-title text-white/90">Solde Actuel</div>
          <div className="stat-value text-3xl">{stats.currentBalance.toLocaleString('fr-FR')} FCFA</div>
          <div className="stat-desc text-white/80">
            Cumul des gains en attente d'encaissement
          </div>
        </div>
      </div>

      {/* Commissions avec filtres */}
      <div className="card bg-base-100 shadow-xl">
        <div className="card-body">
          <div className="flex items-center justify-between mb-4">
            <h2 className="card-title text-xl">
              <TrendingUp className="w-5 h-5" />
              Commissions Gagnées
            </h2>
            <div className="join">
              <button
                className={`btn btn-sm join-item ${commissionPreset === 'day' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setCommissionPreset('day')}
              >
                Jour
              </button>
              <button
                className={`btn btn-sm join-item ${commissionPreset === 'week' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setCommissionPreset('week')}
              >
                Semaine
              </button>
              <button
                className={`btn btn-sm join-item ${commissionPreset === 'month' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setCommissionPreset('month')}
              >
                Mois
              </button>
              <button
                className={`btn btn-sm join-item ${commissionPreset === 'year' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setCommissionPreset('year')}
              >
                Année
              </button>
            </div>
          </div>
          <div className="stat bg-secondary/10 rounded-lg">
            <div className="stat-title">Commissions ({commissionPreset === 'day' ? 'du jour' : commissionPreset === 'week' ? 'de la semaine' : commissionPreset === 'month' ? 'du mois' : 'de l\'année'})</div>
            <div className="stat-value text-secondary text-3xl">
              {filteredCommissions.toLocaleString('fr-FR')} FCFA
            </div>
            <div className="stat-desc">
              {commissionPreset === 'day' && new Date(selectedDate).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              {commissionPreset === 'week' && '7 derniers jours'}
              {commissionPreset === 'month' && 'Depuis le 1er du mois'}
              {commissionPreset === 'year' && 'Depuis le 1er janvier'}
            </div>
          </div>
        </div>
      </div>

      {/* Gains versés avec filtres */}
      <div className="card bg-base-100 shadow-xl">
        <div className="card-body">
          <div className="flex items-center justify-between mb-4">
            <h2 className="card-title text-xl">
              <DollarSign className="w-5 h-5" />
              Gains Versés à la Boutique
            </h2>
            <div className="join">
              <button
                className={`btn btn-sm join-item ${paidPreset === 'day' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setPaidPreset('day')}
              >
                Jour
              </button>
              <button
                className={`btn btn-sm join-item ${paidPreset === 'week' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setPaidPreset('week')}
              >
                Semaine
              </button>
              <button
                className={`btn btn-sm join-item ${paidPreset === 'month' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setPaidPreset('month')}
              >
                Mois
              </button>
              <button
                className={`btn btn-sm join-item ${paidPreset === 'year' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setPaidPreset('year')}
              >
                Année
              </button>
            </div>
          </div>
          <div className="stat bg-warning/10 rounded-lg">
            <div className="stat-title">Gains versés ({paidPreset === 'day' ? 'du jour' : paidPreset === 'week' ? 'de la semaine' : paidPreset === 'month' ? 'du mois' : 'de l\'année'})</div>
            <div className="stat-value text-warning text-3xl">
              {filteredPaidToBoutique.toLocaleString('fr-FR')} FCFA
            </div>
            <div className="stat-desc">
              {paidPreset === 'day' && new Date(selectedDate).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              {paidPreset === 'week' && '7 derniers jours'}
              {paidPreset === 'month' && 'Depuis le 1er du mois'}
              {paidPreset === 'year' && 'Depuis le 1er janvier'}
            </div>
          </div>
        </div>
      </div>

      {/* Récapitulatif de la journée */}
      {(stats.dailyDeliveries > 0 || stats.dailyRevenue > 0 || stats.totalPaidToBoutique > 0) && (
        <div className="card bg-base-100 shadow-xl">
          <div className="card-body">
            <h2 className="card-title text-xl mb-4">
              <Calendar className="w-5 h-5" />
              Récapitulatif de la Journée - {new Date(selectedDate).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="stat bg-success/10 rounded-lg">
                <div className="stat-title">Gains Non Encaissés</div>
                <div className="stat-value text-success text-2xl">
                  {stats.dailyRevenue.toLocaleString('fr-FR')} FCFA
                </div>
                <div className="stat-desc">
                  Montant en attente d'encaissement
                </div>
              </div>
              <div className="stat bg-primary/10 rounded-lg">
                <div className="stat-title">Livraisons Complétées</div>
                <div className="stat-value text-primary text-2xl">
                  {stats.dailyDeliveries}
                </div>
                <div className="stat-desc">
                  Nombre de livraisons effectuées
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Historique des gains versés */}
      <div className="card bg-base-100 shadow-xl">
        <div className="card-body">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <h2 className="card-title text-xl">
                <DollarSign className="w-5 h-5" />
                Historique des Gains Versés à la Boutique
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
                    className={`btn btn-sm join-item ${historyPreset === 'all' ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setHistoryPreset('all')}
                  >
                    Tous
                  </button>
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
                {historyPreset === 'all' && 'Toutes les périodes'}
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

          {paymentsLoading ? (
            <div className="flex justify-center py-6">
              <span className="loading loading-spinner loading-lg"></span>
            </div>
          ) : paymentsToBoutique.length === 0 ? (
            <div className="alert alert-info">
              <Info className="w-5 h-5" />
              <div>
                <h3 className="font-bold">Aucun paiement trouvé</h3>
                <p className="text-sm">
                  Aucun gain versé à la boutique n'a été enregistré sur cette période.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Résumé global */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="stat bg-base-200 rounded-lg">
                  <div className="stat-title">Total paiements</div>
                  <div className="stat-value text-2xl">{paymentsToBoutique.length}</div>
                </div>
                <div className="stat bg-success text-success-content rounded-lg">
                  <div className="stat-title">Total déposé</div>
                  <div className="stat-value text-2xl">
                    {paymentsToBoutique.reduce((sum, p) => sum + (p.amount || 0), 0).toLocaleString('fr-FR')} FCFA
                  </div>
                </div>
                <div className="stat bg-secondary text-secondary-content rounded-lg">
                  <div className="stat-title">Total commissions</div>
                  <div className="stat-value text-2xl">
                    {paymentsToBoutique.reduce((sum, p) => sum + (p.totalCommission || 0), 0).toLocaleString('fr-FR')} FCFA
                  </div>
                </div>
                <div className="stat bg-base-200 rounded-lg">
                  <div className="stat-title">Total commandes</div>
                  <div className="stat-value text-2xl">
                    {paymentsToBoutique.reduce((sum, p) => sum + (p.totalOrders || 0), 0)}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
              <table className="table table-zebra">
                <thead>
                  <tr>
                    <th>Date & Heure</th>
                    <th className="text-right">Montant Déposé</th>
                    <th className="text-right">Commissions</th>
                    <th className="text-right">Ventes Total</th>
                    <th className="text-right">Commandes</th>
                    <th>Encaissé par</th>
                  </tr>
                </thead>
                <tbody>
                  {paymentsToBoutique.map((payment) => (
                    <tr key={payment._id}>
                      <td>
                        <div className="font-semibold">
                          {new Date(payment.date).toLocaleDateString('fr-FR')}
                        </div>
                        <div className="text-xs text-base-content/60">
                          {new Date(payment.closedAt).toLocaleTimeString('fr-FR', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </div>
                      </td>
                      <td className="text-right font-bold text-success">
                        {payment.amount.toLocaleString('fr-FR')} FCFA
                      </td>
                      <td className="text-right font-bold text-secondary">
                        {(payment.totalCommission || 0).toLocaleString('fr-FR')} FCFA
                      </td>
                      <td className="text-right font-semibold">
                        {(payment.totalAmount || 0).toLocaleString('fr-FR')} FCFA
                      </td>
                      <td className="text-right">
                        <span className="badge badge-info">
                          {payment.totalOrders || 0}
                        </span>
                      </td>
                      <td>
                        {payment.cashier ? (
                          <div className="font-semibold">
                            {payment.cashier.firstName} {payment.cashier.lastName}
                          </div>
                        ) : (
                          <span className="text-base-content/50">Non disponible</span>
                        )}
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

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-warning">
            <Clock className="w-8 h-8" />
          </div>
          <div className="stat-title">Commandes en Attente</div>
          <div className="stat-value text-warning">{stats.pendingOrders}</div>
          <div className="stat-desc">À livrer</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-success">
            <CheckCircle className="w-8 h-8" />
          </div>
          <div className="stat-title">Commandes Livrées</div>
          <div className="stat-value text-success">{stats.completedDeliveries}</div>
          <div className="stat-desc">Complétées</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-info">
            <Package className="w-8 h-8" />
          </div>
          <div className="stat-title">Stock Personnel</div>
          <div className="stat-value text-info">{stats.totalStockItems}</div>
          <div className="stat-desc">Produits</div>
        </div>

        <div className="stat bg-base-100 rounded-lg shadow">
          <div className="stat-figure text-error">
            <AlertTriangle className="w-6 h-8" />
          </div>
          <div className="stat-title">Stock Faible</div>
          <div className="stat-value text-error">{stats.lowStockItems}</div>
          <div className="stat-desc">Produits</div>
        </div>
      </div>

      {/* Stock Alert */}
      {stats.lowStockItems > 0 && (
        <div className="card bg-warning/10 border-warning shadow">
          <div className="card-body">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="w-6 h-6 text-warning" />
              <h2 className="card-title text-warning">Stock Faible</h2>
            </div>
            <p className="text-warning">
              Vous avez {stats.lowStockItems} produit(s) avec un stock faible. 
              Considérez faire une demande de réapprovisionnement.
            </p>
          </div>
        </div>
      )}

      {/* Pending Orders */}
      <div className="card bg-base-100 shadow">
        <div className="card-body">
          <div className="flex items-center gap-3 mb-4">
            <AlertCircle className="w-6 h-6 text-warning" />
            <h2 className="card-title">Commandes en Attente de Livraison</h2>
            <div className="badge badge-warning">{pendingOrders.length}</div>
          </div>
          
          {pendingOrders.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle className="w-16 h-16 text-success mx-auto mb-4" />
              <p className="text-lg font-medium">Aucune commande en attente</p>
              <p className="text-base-content/70">Toutes vos commandes sont à jour</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingOrders.map((order) => (
                <div key={order._id} className="flex items-center justify-between p-4 bg-base-200 rounded-lg hover:bg-base-300 transition-colors">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 bg-warning rounded-lg">
                        <Package className="w-5 h-5 text-warning-content" />
                      </div>
                      <div>
                        <p className="font-bold text-lg">{order.orderNumber}</p>
                        <div className="badge badge-outline badge-sm mt-1">
                          {order.status === 'READY' ? 'Prête' :
                           order.status === 'REQUESTED' ? 'Demandée' :
                           order.status === 'PREPARING' ? 'En préparation' :
                           order.status === 'PICKED_UP' ? 'Récupérée' :
                           order.status === 'IN_TRANSIT' ? 'En transit' :
                           order.status}
                        </div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-3 text-sm">
                      <div>
                        <p className="text-base-content/70">Client</p>
                        <p className="font-medium">
                          {order.client ? `${order.client.firstName} ${order.client.lastName}` : 'Client inconnu'}
                        </p>
                        {order.client?.phone && (
                          <p className="text-xs text-base-content/50">📞 {order.client.phone}</p>
                        )}
                      </div>
                      <div>
                        <p className="text-base-content/70">Adresse de livraison</p>
                        <p className="font-medium flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {order.client?.address || order.deliveryAddress || 'Adresse non spécifiée'}
                        </p>
                      </div>
                      <div>
                        <p className="text-base-content/70">Boutique</p>
                        <p className="font-medium">{order.boutique?.name || 'Boutique inconnue'}</p>
                      </div>
                      <div>
                        <p className="text-base-content/70">Montant total</p>
                        <p className="font-bold text-success text-lg">{order.totalAmount?.toLocaleString()} FCFA</p>
                      </div>
                    </div>

                    {order.items && order.items.length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs text-base-content/50">
                          {order.items.length} produit(s) dans cette commande
                        </p>
                      </div>
                    )}

                    {order.notes && (
                      <div className="mt-2 p-2 bg-info/10 rounded text-sm">
                        <p className="text-xs text-base-content/70 italic">📝 Note: {order.notes}</p>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex flex-col items-end gap-3 ml-4">
                    <div className="text-right">
                      <p className="text-xs text-base-content/50">
                        Créée le {new Date(order.createdAt).toLocaleDateString('fr-FR')}
                      </p>
                      <p className="text-xs text-base-content/50">
                        {new Date(order.createdAt).toLocaleTimeString('fr-FR')}
                      </p>
                    </div>
                    <button
                      onClick={() => handleMarkAsDelivered(order._id)}
                      className="btn btn-success btn-sm"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Marquer Livré
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card bg-base-100 shadow">
        <div className="card-body">
          <h2 className="card-title">Actions Rapides</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button 
              className="btn btn-primary"
              onClick={fetchDashboardData}
            >
              <Clock className="w-4 h-4" />
              Actualiser
            </button>
            <a href="/deliveries" className="btn btn-info">
              <Package className="w-4 h-4" />
              Voir Toutes les Commandes
            </a>
            <a href="/delivery-persons/stock" className="btn btn-warning">
              <Package className="w-4 h-4" />
              Mon Stock
            </a>
            <a href="/delivery-persons/replenishment" className="btn btn-success">
              <TrendingUp className="w-4 h-4" />
              Demander Stock
            </a>
            <a href="/delivery-persons/returns" className="btn btn-error">
              <AlertTriangle className="w-4 h-4" />
              Retour Produits
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DeliveryPersonDashboard
