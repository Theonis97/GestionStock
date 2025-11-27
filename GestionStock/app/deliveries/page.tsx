"use client"
import React, { useEffect, useState } from 'react'
import Wrapper from '../components/Wrapper'
import { useAuth } from '../contexts/AuthContext';
import { Package2, Plus, Trash2, ShoppingCart, Eye, Edit, Truck, MoreVertical, Briefcase } from 'lucide-react';
import { toast } from 'react-toastify';
import EmptyState from '../components/EmptyState'
import ProductImage from '../components/ProductImage'
import { Order } from '../types';
interface Client {
  _id: string
  firstName: string
  lastName: string
  email?: string
  phone: string
  address?: string
}

interface Product {
  _id: string
  name: string
  price: number
  unit: string
  imageUrl: string
  category: {
    name: string
  }
}

interface OrderItem {
  warehouseProductId: string
  name: string
  quantity: number
  unitPrice: number
  totalPrice: number
  imageUrl: string
  category: string
}

// Order interface imported from types.ts

const DeliveriesPage = () => {
  const { user } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [boutiques, setBoutiques] = useState<any[]>([])
  const [showForm, setShowForm] = useState(false)
  const [showClientModal, setShowClientModal] = useState(false)
  const [loading, setLoading] = useState(true)
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedOrderForAssign, setSelectedOrderForAssign] = useState<Order | null>(null)
  const [selectedOrderForCancel, setSelectedOrderForCancel] = useState<Order | null>(null)
  const [selectedOrderForView, setSelectedOrderForView] = useState<Order | null>(null)
  const [selectedOrderForEdit, setSelectedOrderForEdit] = useState<Order | null>(null)
  const [deliveryPersons, setDeliveryPersons] = useState<any[]>([])
  const [cancelReason, setCancelReason] = useState('')
  const [filterSource, setFilterSource] = useState('ALL') // ALL, WHATSAPP, NORMAL

  // Form states
  const [selectedClientId, setSelectedClientId] = useState('')
  const [selectedBoutiqueId, setSelectedBoutiqueId] = useState('')
  const [selectedProductId, setSelectedProductId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [orderItems, setOrderItems] = useState<OrderItem[]>([])
  const [notes, setNotes] = useState('')

  // Client form states
  const [clientForm, setClientForm] = useState({
    name: '',
    phone: '',
    address: ''
  })

  const fetchData = async () => {
    try {
      let ordersRes
      let allOrders: any[] = []
      
      if (user?.role === 'LIVREUR') {
        // Pour les livreurs, récupérer les commandes disponibles ET leurs commandes assignées
        const token = localStorage.getItem('auth_token')
        const headers = {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        }
        
        const [availableRes, assignedRes] = await Promise.all([
          fetch('/api/orders?assignedToId=available', { headers }),
          fetch(`/api/orders?assignedToId=${user._id}`, { headers })
        ])
        
        const availableData = await availableRes.json()
        const assignedData = await assignedRes.json()
        
        // Combiner les deux listes
        const combinedOrders = [
          ...(availableData.orders || []),
          ...(assignedData.orders || [])
        ]
        
        // Éviter les doublons
        const uniqueOrders = combinedOrders.filter((order, index, self) => 
          index === self.findIndex(o => o._id === order._id)
        )
        
        allOrders = uniqueOrders
        ordersRes = { ok: true } // Simuler une réponse OK
      } else {
        const token = localStorage.getItem('auth_token')
        const headers = {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        }
        ordersRes = await fetch('/api/orders', { headers })
      }
      
      const token = localStorage.getItem('auth_token')
      const headers = {
        ...(token && { 'Authorization': `Bearer ${token}` }),
      }
      
      // Récupérer les commandes normales si ce n'est pas un livreur
      if (ordersRes.ok && user?.role !== 'LIVREUR') {
        const ordersData = await (ordersRes as Response).json()
        // Filtrer uniquement les commandes non-WhatsApp
        allOrders = (ordersData.orders || []).filter((o: any) => o.source !== 'WHATSAPP')
      }
      
      // Récupérer les commandes WhatsApp
      try {
        console.log('📱 Récupération des commandes WhatsApp...')
        const whatsappOrdersRes = await fetch('/api/orders?source=WHATSAPP', { headers })
        console.log('📱 Statut réponse WhatsApp:', whatsappOrdersRes.status)
        if (whatsappOrdersRes.ok) {
          const whatsappOrdersData = await whatsappOrdersRes.json()
          console.log('📱 Données WhatsApp reçues:', whatsappOrdersData)
          const whatsappOrders = whatsappOrdersData.orders || []
          console.log('📱 Nombre de commandes WhatsApp:', whatsappOrders.length)
          
          // Transformer les commandes WhatsApp pour correspondre au format
          const transformedWhatsAppOrders = whatsappOrders.map((order: any) => ({
            ...order,
            source: 'WHATSAPP',
            orderNumber: order.orderNumber || `WA-${order._id.slice(-6)}`,
            client: {
              firstName: order.client?.firstName || 'Client',
              lastName: order.client?.lastName || 'WhatsApp',
              phone: order.client?.phone || order.clientPhone || ''
            },
            boutique: {
              name: order.boutique?.name || 'Boutique WhatsApp',
              boutiquePhone: order.boutique?.boutiquePhone || order.boutiquePhone || ''
            }
          }))
          
          // Combiner toutes les commandes
          allOrders = [...allOrders, ...transformedWhatsAppOrders]
        }
      } catch (whatsappError) {
        console.log('Aucune commande WhatsApp trouvée ou erreur:', whatsappError)
      }
      
      // Trier par date de création (plus récent en premier)
      allOrders.sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime()
        const dateB = new Date(b.createdAt).getTime()
        return dateB - dateA
      })
      
      console.log('✅ Total commandes chargées:', allOrders.length)
      console.log('📱 Commandes WhatsApp:', allOrders.filter(o => o.source === 'WHATSAPP').length)
      console.log('📦 Commandes normales:', allOrders.filter(o => o.source !== 'WHATSAPP').length)
      
      setOrders(allOrders)
      
      const [clientsRes, productsRes, boutiquesRes] = await Promise.all([
        fetch('/api/clients', { headers }),
        fetch('/api/warehouse/products', { headers }),
        fetch('/api/boutiques', { headers })
      ])

      // Récupérer les livreurs selon le rôle
      if (user?.role === 'GESTIONNAIRE_BOUTIQUE' && user.boutiqueId) {
        // Pour le gestionnaire de boutique, récupérer les livreurs de sa boutique
        const deliveryPersonsRes = await fetch(`/api/users?role=LIVREUR&boutiqueId=${user.boutiqueId}`)
        if (deliveryPersonsRes.ok) {
          const deliveryPersonsData = await deliveryPersonsRes.json()
          console.log('📦 Livreurs récupérés (Gestionnaire Boutique):', deliveryPersonsData.length)
          setDeliveryPersons(deliveryPersonsData)
        } else {
          console.error('❌ Erreur lors de la récupération des livreurs')
        }
      } else if (user?.role === 'ADMIN' || user?.role === 'GESTIONNAIRE_STOCK') {
        // Pour admin et gestionnaire de stock, récupérer tous les livreurs
        const deliveryPersonsRes = await fetch('/api/users?role=LIVREUR')
        if (deliveryPersonsRes.ok) {
          const deliveryPersonsData = await deliveryPersonsRes.json()
          console.log('📦 Livreurs récupérés (Admin/Stock):', deliveryPersonsData.length)
          setDeliveryPersons(deliveryPersonsData)
        } else {
          console.error('❌ Erreur lors de la récupération des livreurs')
        }
      }

      if (clientsRes.ok) {
        const clientsData = await clientsRes.json()
        setClients(clientsData)
      }

      if (productsRes.ok) {
        const productsData = await productsRes.json()
        setProducts(productsData)
      } else {
        console.error('❌ Erreur lors du chargement des produits:', productsRes.status)
      }

      if (boutiquesRes.ok) {
        const boutiquesData = await boutiquesRes.json()
        setBoutiques(boutiquesData)
      }
    } catch (error) {
      console.error('Erreur lors du chargement des données:', error)
      toast.error('Erreur lors du chargement des données')
    } finally {
      setLoading(false)
    }
  }

  // Fonction de filtrage des commandes
  const filteredOrders = orders
    .filter(order => {
      if (filterSource === 'ALL') return true;
      if (filterSource === 'WHATSAPP') return order.source === 'WHATSAPP';
      if (filterSource === 'NORMAL') return order.source !== 'WHATSAPP';
      return true;
    })
    // Supprimer les doublons basés sur _id
    .filter((order, index, self) => 
      index === self.findIndex(o => o._id === order._id)
    );

  useEffect(() => {
    fetchData()
    
    // Rafraîchir toutes les 60 secondes (seulement si aucun modal n'est ouvert)
    const interval = setInterval(() => {
      // Ne rafraîchir que si l'utilisateur n'est pas en train d'interagir avec un modal
      if (!showForm && !showViewModal && !showEditModal && 
          !showAssignModal && !showCancelModal && !showClientModal) {
        fetchData()
      }
    }, 60000) // 60 secondes au lieu de 30
    
    return () => clearInterval(interval)
  }, [showForm, showViewModal, showEditModal, showAssignModal, showCancelModal, showClientModal])


  const handleAddProduct = () => {
    if (!selectedProductId || quantity <= 0) {
      toast.error('Veuillez sélectionner un produit et une quantité valide')
      return
    }

    const product = products.find(p => p._id === selectedProductId)
    if (!product) return

    const existingItemIndex = orderItems.findIndex(item => item.warehouseProductId === selectedProductId)
    
    if (existingItemIndex >= 0) {
      // Mettre à jour la quantité existante
      const updatedItems = [...orderItems]
      updatedItems[existingItemIndex].quantity += quantity
      updatedItems[existingItemIndex].totalPrice = updatedItems[existingItemIndex].quantity * updatedItems[existingItemIndex].unitPrice
      setOrderItems(updatedItems)
    } else {
      // Ajouter un nouvel article
      const newItem: OrderItem = {
        warehouseProductId: selectedProductId,
        name: product.name,
        quantity,
        unitPrice: product.price,
        totalPrice: product.price * quantity,
        imageUrl: product.imageUrl,
        category: product.category?.name || 'Sans catégorie'
      }
      setOrderItems([...orderItems, newItem])
    }

    // Reset form
    setSelectedProductId('')
    setQuantity(1)
  }

  const handleRemoveItem = (index: number) => {
    const updatedItems = orderItems.filter((_, i) => i !== index)
    setOrderItems(updatedItems)
  }

  const handleCreateOrder = async () => {
    if (!selectedClientId || orderItems.length === 0) {
      toast.error('Veuillez sélectionner un client et ajouter au moins un produit')
      return
    }

    // Déterminer la boutique selon le rôle
    let targetBoutiqueId = ''
    
    if (user?.role === 'GESTIONNAIRE_BOUTIQUE') {
      // Pour le gestionnaire de boutique, utiliser sa boutique
      if (!user.boutiqueId) {
        toast.error('Boutique non définie')
        return
      }
      targetBoutiqueId = user.boutiqueId
    } else if (user?.role === 'ADMIN' || user?.role === 'GESTIONNAIRE_STOCK') {
      // Pour admin et gestionnaire de stock, utiliser la boutique sélectionnée
      if (!selectedBoutiqueId) {
        toast.error('Veuillez sélectionner une boutique')
        return
      }
      targetBoutiqueId = selectedBoutiqueId
    } else {
      toast.error('Rôle non autorisé pour créer une commande')
      return
    }

    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify({
          clientId: selectedClientId,
          boutiqueId: targetBoutiqueId,
          items: orderItems,
          notes
        })
      })

      if (response.ok) {
        toast.success('Commande créée avec succès')
        setShowForm(false)
        resetForm()
        fetchData()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors de la création de la commande')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de la création de la commande')
    }
  }

  const resetForm = () => {
    setSelectedClientId('')
    setSelectedBoutiqueId('')
    setSelectedProductId('')
    setQuantity(1)
    setOrderItems([])
    setNotes('')
  }

  const handleCreateClient = async () => {
    if (!clientForm.name || !clientForm.phone) {
      toast.error('Nom et téléphone sont obligatoires')
      return
    }

    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch('/api/clients', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify({
          firstName: clientForm.name.split(' ')[0] || clientForm.name,
          lastName: clientForm.name.split(' ').slice(1).join(' ') || clientForm.name.split(' ')[0] || 'Client',
          email: '',
          phone: clientForm.phone,
          address: clientForm.address
        })
      })

      if (response.ok) {
        const newClient = await response.json()
        toast.success('Client créé avec succès')
        setClients([...clients, newClient])
        setSelectedClientId(newClient._id)
        setShowClientModal(false)
        resetClientForm()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors de la création du client')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de la création du client')
    }
  }

  const resetClientForm = () => {
    setClientForm({
      name: '',
      phone: '',
      address: ''
    })
  }

  const handleTakeOrder = async (orderId: string) => {
    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`/api/orders/${orderId}/assign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify({
          deliveryPersonId: user?._id,
          assignmentType: 'MANUAL'
        })
      })

      if (response.ok) {
        toast.success('Commande prise avec succès !')
        fetchData() // Rafraîchir la liste
      } else {
        const error = await response.json()
        toast.error(error.message || 'Erreur lors de la prise de commande')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de la prise de commande')
    }
  }

  const handleAssignOrder = (order: Order) => {
    setSelectedOrderForAssign(order)
    setShowAssignModal(true)
  }

  const handleConfirmAssign = async (deliveryPersonId: string) => {
    if (!selectedOrderForAssign) return

    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`/api/orders/${selectedOrderForAssign._id}/assign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify({
          deliveryPersonId: deliveryPersonId,
          assignmentType: 'MANUAL'
        })
      })

      if (response.ok) {
        toast.success('Commande assignée avec succès!')
        fetchData()
        setShowAssignModal(false)
        setSelectedOrderForAssign(null)
      } else {
        const error = await response.json()
        toast.error(error.message || 'Erreur lors de l\'assignation de la commande')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de l\'assignation de la commande')
    }
  }

  // Fonction pour voir les détails d'une commande
  const handleViewOrder = (order: Order) => {
    setSelectedOrderForView(order)
    setShowViewModal(true)
  }

  // Fonction pour modifier une commande
  const handleEditOrder = (order: Order) => {
    setSelectedOrderForEdit(order)
    setShowEditModal(true)
  }

  // Fonction pour sauvegarder les modifications d'une commande
  const handleSaveEdit = async () => {
    if (!selectedOrderForEdit) return

    const statusElement = document.getElementById('edit_status_select') as HTMLSelectElement
    const notesElement = document.getElementById('edit_notes_textarea') as HTMLTextAreaElement
    
    const newStatus = statusElement?.value || selectedOrderForEdit.status
    const newNotes = notesElement?.value || selectedOrderForEdit.notes || ''

    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`/api/orders/${selectedOrderForEdit._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify({
          status: newStatus,
          notes: newNotes
        })
      })

      if (response.ok) {
        toast.success('✅ Commande modifiée avec succès')
        setShowEditModal(false)
        setSelectedOrderForEdit(null)
        fetchData()
      } else {
        const error = await response.json()
        toast.error(error.message || '❌ Erreur lors de la modification')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('❌ Erreur lors de la modification')
    }
  }

  // Fonction pour supprimer une commande
  const handleDeleteOrder = async (orderId: string) => {
    if (!confirm('⚠️ Êtes-vous sûr de vouloir supprimer cette commande ? Cette action est irréversible.')) {
      return
    }

    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'DELETE',
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        }
      })

      if (response.ok) {
        toast.success('✅ Commande supprimée avec succès')
        fetchData()
      } else {
        const error = await response.json()
        toast.error(error.message || '❌ Erreur lors de la suppression')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('❌ Erreur lors de la suppression')
    }
  }

  // Fonction pour annuler une commande
  const handleCancelOrder = (order: Order) => {
    setSelectedOrderForCancel(order)
    setShowCancelModal(true)
  }

  // Fonction pour confirmer l'annulation avec motif
  const handleConfirmCancel = async () => {
    if (!selectedOrderForCancel || !cancelReason.trim()) {
      toast.error('Veuillez saisir un motif d\'annulation')
      return
    }

    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`/api/orders/${selectedOrderForCancel._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify({
          status: 'CANCELLED',
          cancellationReason: cancelReason
        })
      })

      if (response.ok) {
        toast.success('Commande annulée avec succès')
        fetchData()
        setShowCancelModal(false)
        setSelectedOrderForCancel(null)
        setCancelReason('')
      } else {
        const error = await response.json()
        toast.error(error.message || 'Erreur lors de l\'annulation de la commande')
      }
    } catch (error) {
      console.error('Erreur:', error)
      toast.error('Erreur lors de l\'annulation de la commande')
    }
  }

  // Fonction pour vérifier si le livreur a le stock nécessaire
  const checkDeliveryPersonStock = async (order: Order) => {
    if (!user || user.role !== 'LIVREUR') return true

    try {
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`/api/delivery-persons/${user._id}/stock`, {
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        }
      })

      if (response.ok) {
        const deliveryPersonStock = await response.json()

        console.log('Stock du livreur:', deliveryPersonStock)
        console.log('Items de la commande:', order.items)

        // Vérifier si le livreur a tous les produits nécessaires
        for (const item of order.items) {
          const stockItem = deliveryPersonStock.find((s: any) => s.warehouseProductId === item.warehouseProduct._id)
          if (!stockItem || stockItem.quantity < item.quantity) {
            toast.error(`Stock insuffisant pour le produit ${item.warehouseProduct.name}. Stock disponible: ${stockItem?.quantity || 0}`)
            return false
          }
        }
        return true
      }
    } catch (error) {
      console.error('Erreur lors de la vérification du stock:', error)
    }
    return false
  }

  // Fonction améliorée pour prendre une commande avec vérification du stock
  const handleTakeOrderWithStockCheck = async (order: Order) => {
    const hasStock = await checkDeliveryPersonStock(order)
    if (!hasStock) {
      return
    }

    await handleTakeOrder(order._id)
  }

  const totalAmount = orderItems.reduce((sum, item) => sum + item.totalPrice, 0)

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
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Package2 className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold">
              {user?.role === 'LIVREUR' ? 'Mes Commandes' : 'Gestion des Commandes'}
            </h1>
          </div>
          {user?.role !== 'LIVREUR' && (
            <button 
              onClick={() => setShowForm(true)}
              className="btn btn-primary"
            >
              <Plus className="w-4 h-4" />
              Nouvelle Commande
            </button>
          )}
        </div>

        {/* Filtres */}
        <div className="flex gap-4 mb-6">
          <button 
            className={`btn ${filterSource === 'ALL' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setFilterSource('ALL')}
          >
            Toutes les commandes ({orders.length})
          </button>
          <button 
            className={`btn ${filterSource === 'WHATSAPP' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setFilterSource('WHATSAPP')}
          >
            📱 Commandes WhatsApp ({orders.filter(o => o.source === 'WHATSAPP').length})
          </button>
          <button 
            className={`btn ${filterSource === 'NORMAL' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setFilterSource('NORMAL')}
          >
            Commandes normales ({orders.filter(o => o.source !== 'WHATSAPP').length})
          </button>
        </div>

        {/* Orders List */}
        {filteredOrders.length === 0 ? (
          <EmptyState
            icon={Package2}
            title="Aucune commande"
            message="Commencez par créer votre première commande"
          />
        ) : (
          <div className="card bg-base-100 shadow">
            <div className="card-body">
              <h2 className="card-title">Commandes récentes</h2>
              <div className="overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Numéro</th>
                        <th>Client</th>
                        <th>Boutique</th>
                        <th>Montant</th>
                        <th>Statut</th>
                        {user?.role === 'LIVREUR' && <th>Assignation</th>}
                        <th>Date</th>
                        <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order, index) => (
                      <tr key={order._id || `order-${index}-${order.orderNumber || index}`}>
                        <td className="font-mono">
                          {order.source === 'WHATSAPP' ? (
                            <span className="flex items-center gap-2">
                              <span className="text-green-600">📱</span>
                              {order.orderNumber}
                            </span>
                          ) : (
                            order.orderNumber
                          )}
                        </td>
                        <td>
                          {order.source === 'WHATSAPP' ? (
                            <span className="flex items-center gap-2">
                              <span className="text-green-600">📱</span>
                              {order.client.firstName} {order.client.lastName}
                            </span>
                          ) : (
                            `${order.client.firstName} ${order.client.lastName}`
                          )}
                        </td>
                        <td>
                          {order.source === 'WHATSAPP' ? (
                            <span className="flex items-center gap-2">
                              <span className="text-green-600">📱</span>
                              {order.boutique.name}
                            </span>
                          ) : (
                            order.boutique.name
                          )}
                        </td>
                        <td>{order.totalAmount.toLocaleString()} FCFA</td>
                        <td>
                          <div className="flex flex-col gap-1">
                            <span className={`badge ${
                              order.status === 'REQUESTED' ? 'badge-warning' :
                              order.status === 'CONFIRMED' ? 'badge-info' :
                              order.status === 'PREPARING' ? 'badge-warning' :
                              order.status === 'READY' ? 'badge-success' :
                              order.status === 'PICKED_UP' ? 'badge-info' :
                              order.status === 'IN_TRANSIT' ? 'badge-warning' :
                              order.status === 'DELIVERED' ? 'badge-success' :
                              order.status === 'PAID' ? 'badge-success' :
                              order.status === 'CLOSED' ? 'badge-neutral' :
                              order.status === 'CANCELLED' ? 'badge-error' :
                              'badge-neutral'
                            }`}>
                              {order.status === 'CANCELLED' ? 'Annulée' : 
                               order.status === 'REQUESTED' ? 'Demandée' :
                               order.status === 'CONFIRMED' ? 'Confirmée' :
                               order.status === 'PREPARING' ? 'En préparation' :
                               order.status === 'READY' ? 'Prête' :
                               order.status === 'PICKED_UP' ? 'Récupérée' :
                               order.status === 'IN_TRANSIT' ? 'En cours' :
                               order.status === 'DELIVERED' ? 'Livrée' :
                               order.status === 'PAID' ? 'Payée' :
                               order.status === 'CLOSED' ? 'Fermée' :
                               order.status}
                            </span>
                            {order.source === 'WHATSAPP' && (
                              <span className="text-xs text-green-600 font-medium">
                                📱 Commande WhatsApp
                              </span>
                            )}
                            {order.status === 'CANCELLED' && order.cancellationReason && (
                              <span className="text-xs text-gray-500 italic">
                                Motif: {order.cancellationReason}
                              </span>
                            )}
                          </div>
                        </td>
                        {user?.role === 'LIVREUR' && (
                          <td>
                            <div className="flex flex-col gap-1">
                              <span className={`badge ${
                                order.assignedTo ? 'badge-info' : 'badge-warning'
                              }`}>
                                {order.assignedTo ? 'Assignée' : 'Disponible'}
                              </span>
                              {order.canTake !== undefined && !order.assignedTo && (
                                <span className={`badge badge-xs ${
                                  order.canTake ? 'badge-success' : 'badge-ghost'
                                }`}>
                                  {order.canTake ? '✓ Dans votre zone' : 'ℹ️ Hors zone'}
                                </span>
                              )}
                            </div>
                          </td>
                        )}
                        <td>{new Date(order.createdAt).toLocaleDateString('fr-FR')}</td>
                        <td>
                          <div className="flex gap-2 items-center">
                            {user?.role === 'LIVREUR' && order.assignedTo && order.assignedTo._id === user._id && (
                              <span className="badge badge-success">Ma commande</span>
                            )}
                            
                            {/* Menu déroulant avec trois points */}
                            <div className="dropdown dropdown-end dropdown-hover">
                              <div 
                                tabIndex={0} 
                                role="button" 
                                className="btn btn-ghost btn-sm"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </div>
                              <ul className="dropdown-content menu bg-white rounded-lg z-[9999] w-52 p-2 shadow-xl border border-gray-100">
                                  <li>
                                    <button 
                                      className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-gray-50 rounded-md w-full text-left"
                                      onClick={() => handleViewOrder(order)}
                                    >
                                      <Eye className="w-4 h-4 text-gray-600" />
                                      <span className="text-gray-700">Voir</span>
                                    </button>
                                  </li>
                                  {(user?.role === 'ADMIN' || user?.role === 'GESTIONNAIRE_STOCK' || user?.role === 'GESTIONNAIRE_BOUTIQUE') && (order.status === 'READY' || order.status === 'REQUESTED') && (
                                    <li>
                                      <button 
                                        className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-gray-50 rounded-md w-full text-left"
                                        onClick={() => handleEditOrder(order)}
                                      >
                                        <Edit className="w-4 h-4 text-gray-600" />
                                        <span className="text-gray-700">Modifier</span>
                                      </button>
                                    </li>
                                  )}
                                  {(user?.role === 'GESTIONNAIRE_BOUTIQUE' || user?.role === 'ADMIN' || user?.role === 'GESTIONNAIRE_STOCK') && (order.status === 'READY' || order.status === 'REQUESTED') && !order.assignedTo && (
                                    <li>
                                      <button 
                                        className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-gray-50 rounded-md w-full text-left"
                                        onClick={() => handleAssignOrder(order)}
                                      >
                                        <Briefcase className="w-4 h-4 text-gray-600" />
                                        <span className="text-gray-700">Assigner</span>
                                      </button>
                                    </li>
                                  )}
                                  {user?.role === 'LIVREUR' && (order.status === 'READY' || order.status === 'REQUESTED') && !order.assignedTo && (
                                    <li>
                                      <button 
                                        className={`flex items-center gap-3 px-3 py-2 text-sm hover:bg-gray-50 rounded-md w-full text-left ${
                                          order.canTake === false ? 'opacity-50 cursor-not-allowed' : ''
                                        }`}
                                        onClick={() => {
                                          if (order.canTake === false) {
                                            toast.error('Cette commande n\'est pas dans votre zone. Vous pouvez la voir mais pas la prendre.')
                                            return
                                          }
                                          handleTakeOrderWithStockCheck(order)
                                        }}
                                        disabled={order.canTake === false}
                                      >
                                        <Truck className="w-4 h-4 text-gray-600" />
                                        <span className="text-gray-700">
                                          {order.canTake === false ? 'Non disponible (hors zone)' : 'Prendre'}
                                        </span>
                                        {order.canTake === true && (
                                          <span className="ml-auto text-green-600 text-xs">✓ Dans votre zone</span>
                                        )}
                                      </button>
                                    </li>
                                  )}
                                  {(user?.role === 'ADMIN' || user?.role === 'GESTIONNAIRE_STOCK') && order.status !== 'DELIVERED' && order.status !== 'PAID' && order.status !== 'CLOSED' && (
                                    <li>
                                      <button 
                                        className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-gray-50 rounded-md w-full text-left"
                                        onClick={() => handleDeleteOrder(order._id)}
                                      >
                                        <Trash2 className="w-4 h-4 text-red-500" />
                                        <span className="text-red-600">Supprimer</span>
                                      </button>
                                    </li>
                                  )}
                                  {/* Bouton Annuler pour les gestionnaires */}
                                  {(user?.role === 'ADMIN' || user?.role === 'GESTIONNAIRE_STOCK' || user?.role === 'GESTIONNAIRE_BOUTIQUE') && (order.status === 'READY' || order.status === 'REQUESTED') && (
                                    <li>
                                      <button 
                                        className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-gray-50 rounded-md w-full text-left"
                                        onClick={() => handleCancelOrder(order)}
                                      >
                                        <Trash2 className="w-4 h-4 text-red-500" />
                                        <span className="text-red-600">Annuler</span>
                                      </button>
                                    </li>
                                  )}
                                  {/* Bouton Annuler pour les livreurs */}
                                  {user?.role === 'LIVREUR' && order.assignedTo?._id === user._id && (order.status === 'PICKED_UP' || order.status === 'IN_TRANSIT') && (
                                    <li>
                                      <button 
                                        className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-gray-50 rounded-md w-full text-left"
                                        onClick={() => handleCancelOrder(order)}
                                      >
                                        <Trash2 className="w-4 h-4 text-red-500" />
                                        <span className="text-red-600">Annuler</span>
                                      </button>
                                    </li>
                                  )}
                              </ul>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Order Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Ajouter une commande</h2>
                <button 
                  onClick={() => setShowForm(false)}
                  className="btn btn-sm btn-circle btn-ghost"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-6">
                {/* Client Selection */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Client</label>
                    <select
                      value={selectedClientId}
                      onChange={(e) => setSelectedClientId(e.target.value)}
                      className="w-full select select-bordered"
                    >
                      <option value="">Sélectionner un client</option>
                      {clients.map((client) => (
                        <option key={client._id} value={client._id}>
                          {client.firstName} {client.lastName} - {client.phone}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button 
                      onClick={() => setShowClientModal(true)}
                      className="btn btn-outline"
                    >
                      <Plus className="w-4 h-4" />
                      Ajouter Un Nouveau Client
                    </button>
                  </div>
                </div>

                {/* Boutique Selection - Only for ADMIN and GESTIONNAIRE_STOCK */}
                {(user?.role === 'ADMIN' || user?.role === 'GESTIONNAIRE_STOCK') && (
                  <div>
                    <label className="block text-sm font-medium mb-2">Boutique *</label>
                    <select
                      value={selectedBoutiqueId}
                      onChange={(e) => setSelectedBoutiqueId(e.target.value)}
                      className="w-full select select-bordered"
                    >
                      <option value="">Sélectionner une boutique</option>
                      {boutiques.map((boutique) => (
                        <option key={boutique._id} value={boutique._id}>
                          {boutique.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Product Selection */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Produit</label>
                    <select
                      value={selectedProductId}
                      onChange={(e) => setSelectedProductId(e.target.value)}
                      className="w-full select select-bordered"
                    >
                      <option value="">Sélectionner un produit</option>
                      {products.map((product) => (
                        <option key={product._id} value={product._id}>
                          {product.name} - {product.price.toLocaleString()} FCFA
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Quantité</label>
                    <input
                      type="number"
                      min="1"
                      value={quantity}
                      onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                      className="w-full input input-bordered"
                    />
                  </div>
                  <div className="flex items-end">
                    <button 
                      onClick={handleAddProduct}
                      className="btn btn-primary w-full"
                    >
                      <Plus className="w-4 h-4" />
                      Ajouter Produit
                    </button>
                  </div>
                </div>

                {/* Order Items */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Articles de la commande</h3>
                  {orderItems.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      Aucun produit ajouté.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Produit</th>
                            <th>Quantité</th>
                            <th>Prix Unitaire</th>
                            <th>Total</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {orderItems.map((item, index) => (
                            <tr key={index}>
                              <td>
                                <div className="flex items-center gap-3">
                                  <ProductImage 
                                    src={item.imageUrl} 
                                    alt={item.name}
                                    heightClass="h-12"
                                    widthClass="w-12"
                                  />
                                  <div>
                                    <div className="font-medium">{item.name}</div>
                                    <div className="text-sm text-gray-500">{item.category}</div>
                                  </div>
                                </div>
                              </td>
                              <td>{item.quantity}</td>
                              <td>{item.unitPrice.toLocaleString()} FCFA</td>
                              <td>{item.totalPrice.toLocaleString()} FCFA</td>
                              <td>
                                <button 
                                  onClick={() => handleRemoveItem(index)}
                                  className="btn btn-sm btn-error btn-ghost"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Total and Notes */}
                <div className="border-t pt-4">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-lg font-semibold">Montant Total: {totalAmount.toLocaleString()} FCFA</span>
                  </div>
                  
                  <div className="mb-4">
                    <label className="block text-sm font-medium mb-2">Notes (optionnel)</label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full textarea textarea-bordered"
                      rows={3}
                      placeholder="Notes sur la commande..."
                    />
                  </div>

                  <div className="flex gap-4">
                    <button 
                      onClick={() => setShowForm(false)}
                      className="btn btn-ghost flex-1"
                    >
                      Annuler
                    </button>
                    <button 
                      onClick={handleCreateOrder}
                      className="btn btn-primary flex-1"
                      disabled={!selectedClientId || orderItems.length === 0}
                    >
                      <ShoppingCart className="w-4 h-4" />
                      Créer La Commande
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Client Modal */}
        {showClientModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Ajouter un Nouveau Client</h2>
                <button 
                  onClick={() => {
                    setShowClientModal(false)
                    resetClientForm()
                  }}
                  className="btn btn-sm btn-circle btn-ghost"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Nom complet</label>
                  <input
                    type="text"
                    value={clientForm.name}
                    onChange={(e) => setClientForm({...clientForm, name: e.target.value})}
                    className="w-full input input-bordered"
                    placeholder="Nom complet"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Téléphone</label>
                  <input
                    type="tel"
                    value={clientForm.phone}
                    onChange={(e) => setClientForm({...clientForm, phone: e.target.value})}
                    className="w-full input input-bordered"
                    placeholder="Téléphone"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Adresse</label>
                  <input
                    type="text"
                    value={clientForm.address}
                    onChange={(e) => setClientForm({...clientForm, address: e.target.value})}
                    className="w-full input input-bordered"
                    placeholder="Adresse"
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    onClick={() => {
                      setShowClientModal(false)
                      resetClientForm()
                    }}
                    className="btn btn-ghost flex-1"
                  >
                    Annuler
                  </button>
                  <button 
                    onClick={handleCreateClient}
                    className="btn btn-primary flex-1"
                    disabled={!clientForm.name || !clientForm.phone}
                  >
                    Créer
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Assign Order Modal */}
        {showAssignModal && selectedOrderForAssign && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Assigner la Commande</h2>
                <button 
                  onClick={() => {
                    setShowAssignModal(false)
                    setSelectedOrderForAssign(null)
                  }}
                  className="btn btn-sm btn-circle btn-ghost"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600 mb-2">
                    Commande: <strong>{selectedOrderForAssign.orderNumber}</strong>
                  </p>
                  <p className="text-sm text-gray-600">
                    Client: <strong>{selectedOrderForAssign.client.firstName} {selectedOrderForAssign.client.lastName}</strong>
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Sélectionner un livreur *</label>
                  <select 
                    className="w-full select select-bordered"
                    id="assign_delivery_person"
                  >
                    <option value="">Choisir un livreur</option>
                    {deliveryPersons.length > 0 ? (
                      deliveryPersons.map((person) => (
                        <option key={person._id} value={person._id}>
                          {person.firstName} {person.lastName}
                          {person.boutique && ` - ${person.boutique.name}`}
                        </option>
                      ))
                    ) : (
                      <option value="" disabled>Aucun livreur disponible</option>
                    )}
                  </select>
                  {deliveryPersons.length === 0 && (
                    <p className="text-sm text-yellow-600 mt-1">
                      ⚠️ Aucun livreur trouvé. Créez d'abord un livreur depuis le menu.
                    </p>
                  )}
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    onClick={() => {
                      setShowAssignModal(false)
                      setSelectedOrderForAssign(null)
                    }}
                    className="btn btn-ghost flex-1"
                  >
                    Annuler
                  </button>
                  <button 
                    onClick={() => {
                      const selectElement = document.getElementById('assign_delivery_person') as HTMLSelectElement
                      const deliveryPersonId = selectElement.value
                      if (deliveryPersonId) {
                        handleConfirmAssign(deliveryPersonId)
                      } else {
                        toast.error('Veuillez sélectionner un livreur')
                      }
                    }}
                    className="btn btn-primary flex-1"
                  >
                    Assigner
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* View Order Modal */}
        {showViewModal && selectedOrderForView && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Détails de la Commande</h2>
                <button 
                  onClick={() => {
                    setShowViewModal(false)
                    setSelectedOrderForView(null)
                  }}
                  className="btn btn-sm btn-circle btn-ghost"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Numéro de commande</p>
                    <p className="font-semibold">{selectedOrderForView.orderNumber}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Statut</p>
                    <div className="flex flex-col gap-1">
                      <span className={`badge ${
                        selectedOrderForView.status === 'READY' ? 'badge-success' :
                        selectedOrderForView.status === 'IN_PROGRESS' ? 'badge-warning' :
                        selectedOrderForView.status === 'DELIVERED' ? 'badge-info' :
                        selectedOrderForView.status === 'CANCELLED' ? 'badge-error' : 'badge-neutral'
                      }`}>
                        {selectedOrderForView.status === 'READY' ? 'Prête' :
                         selectedOrderForView.status === 'IN_PROGRESS' ? 'En cours' :
                         selectedOrderForView.status === 'DELIVERED' ? 'Livrée' :
                         selectedOrderForView.status === 'CANCELLED' ? 'Annulée' : selectedOrderForView.status}
                      </span>
                      {selectedOrderForView.status === 'CANCELLED' && selectedOrderForView.cancellationReason && (
                        <div className="text-xs text-gray-500 italic">
                          <strong>Motif d'annulation:</strong> {selectedOrderForView.cancellationReason}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-gray-600">Client</p>
                  <p className="font-semibold">{selectedOrderForView.client.firstName} {selectedOrderForView.client.lastName}</p>
                  <p className="text-sm text-gray-500">{selectedOrderForView.client.phone}</p>
                  <p className="text-sm text-gray-500">{selectedOrderForView.client.address}</p>
                </div>

                {selectedOrderForView.assignedTo && (
                  <div>
                    <p className="text-sm text-gray-600">Livreur assigné</p>
                    <p className="font-semibold">{selectedOrderForView.assignedTo.firstName} {selectedOrderForView.assignedTo.lastName}</p>
                  </div>
                )}

                <div>
                  <p className="text-sm text-gray-600 mb-2">Produits commandés</p>
                  <div className="space-y-2">
                    {selectedOrderForView.items.map((item, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                        <div className="flex items-center gap-3">
                          <ProductImage 
                            src={item.warehouseProduct.imageUrl || '/placeholder-product.svg'} 
                            alt={item.warehouseProduct.name}
                            heightClass="h-10"
                            widthClass="w-10"
                          />
                          <div>
                            <p className="font-medium">{item.warehouseProduct.name}</p>
                            <p className="text-sm text-gray-500">Quantité: {item.quantity}</p>
                          </div>
                        </div>
                        <p className="font-semibold">{item.totalPrice} FCFA</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-between items-center pt-4 border-t">
                  <span className="text-lg font-bold">Total: {selectedOrderForView.totalAmount} FCFA</span>
                </div>

                {selectedOrderForView.notes && (
                  <div>
                    <p className="text-sm text-gray-600">Notes</p>
                    <p className="text-sm">{selectedOrderForView.notes}</p>
                  </div>
                )}

                {selectedOrderForView.cancellationReason && (
                  <div>
                    <p className="text-sm text-gray-600">Motif d'annulation</p>
                    <p className="text-sm text-red-600">{selectedOrderForView.cancellationReason}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Cancel Order Modal */}
        {showCancelModal && selectedOrderForCancel && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Annuler la Commande</h2>
                <button 
                  onClick={() => {
                    setShowCancelModal(false)
                    setSelectedOrderForCancel(null)
                    setCancelReason('')
                  }}
                  className="btn btn-sm btn-circle btn-ghost"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600 mb-2">
                    Commande: <strong>{selectedOrderForCancel.orderNumber}</strong>
                  </p>
                  <p className="text-sm text-gray-600">
                    Client: <strong>{selectedOrderForCancel.client.firstName} {selectedOrderForCancel.client.lastName}</strong>
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Motif d'annulation *</label>
                  <textarea
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="w-full textarea textarea-bordered"
                    rows={3}
                    placeholder="Expliquez pourquoi cette commande est annulée..."
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    onClick={() => {
                      setShowCancelModal(false)
                      setSelectedOrderForCancel(null)
                      setCancelReason('')
                    }}
                    className="btn btn-ghost flex-1"
                  >
                    Annuler
                  </button>
                  <button 
                    onClick={handleConfirmCancel}
                    className="btn btn-error flex-1"
                  >
                    Confirmer l'annulation
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Edit Order Modal */}
        {showEditModal && selectedOrderForEdit && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Modifier la Commande</h2>
                <button 
                  onClick={() => {
                    setShowEditModal(false)
                    setSelectedOrderForEdit(null)
                  }}
                  className="btn btn-sm btn-circle btn-ghost"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">
                      <span className="label-text">Numéro de commande</span>
                    </label>
                    <input 
                      type="text" 
                      className="input input-bordered w-full" 
                      value={selectedOrderForEdit.orderNumber}
                      disabled
                    />
                  </div>
                  <div>
                    <label className="label">
                      <span className="label-text">Statut</span>
                    </label>
                    <select 
                      id="edit_status_select"
                      className="select select-bordered w-full"
                      defaultValue={selectedOrderForEdit.status}
                    >
                      <option value="REQUESTED">Demandée</option>
                      <option value="CONFIRMED">Confirmée</option>
                      <option value="PREPARING">En préparation</option>
                      <option value="READY">Prête</option>
                      <option value="PICKED_UP">Récupérée</option>
                      <option value="IN_TRANSIT">En transit</option>
                      <option value="DELIVERED">Livrée</option>
                      <option value="PAID">Payée</option>
                      <option value="CLOSED">Fermée</option>
                      <option value="CANCELLED">Annulée</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="label">
                    <span className="label-text">Notes</span>
                  </label>
                  <textarea 
                    id="edit_notes_textarea"
                    className="textarea textarea-bordered w-full" 
                    rows={3}
                    placeholder="Notes sur la commande..."
                    defaultValue={selectedOrderForEdit.notes || ''}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button 
                    onClick={() => {
                      setShowEditModal(false)
                      setSelectedOrderForEdit(null)
                    }}
                    className="btn btn-ghost"
                  >
                    Annuler
                  </button>
                  <button 
                    onClick={handleSaveEdit}
                    className="btn btn-primary"
                  >
                    💾 Sauvegarder
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Wrapper>
  )
}

export default DeliveriesPage