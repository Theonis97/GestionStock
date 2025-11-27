"use client"
import React, { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { MapPin, Plus, Edit, Trash2, Users, DollarSign, Clock, Eye } from 'lucide-react'
import DeliveryMapOptimized from '../components/DeliveryMapOptimized'
import Wrapper from '../components/Wrapper'

interface Zone {
  _id: string
  name: string
  description?: string
  color: string
  boutiqueId: string
  boutique?: {
    _id: string
    name: string
  }
  boundaries: any
  center: {
    latitude: number
    longitude: number
  }
  radius?: number
  isActive: boolean
  deliveryFee?: number
  estimatedDeliveryTime?: number
  deliveryPersonsCount: number
  createdAt: string
  updatedAt: string
}

interface Order {
  _id: string
  orderNumber: string
  status: string
  totalAmount: number
  deliveryAddress?: string
  latitude: number
  longitude: number
  client?: any
  deliveryPerson?: any
  zone?: any
  createdAt: string
}

export default function DeliveryZonesPage() {
  const { user, authenticatedFetch } = useAuth()
  const [zones, setZones] = useState<Zone[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showMapView, setShowMapView] = useState(false)
  const [selectedZone, setSelectedZone] = useState<Zone | null>(null)
  const [selectedBoutique, setSelectedBoutique] = useState<string>('')
  const [boutiques, setBoutiques] = useState<any[]>([])
  const [deliveryPersonZoneIds, setDeliveryPersonZoneIds] = useState<string[]>([])

  // Formulaire
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#3B82F6',
    boutiqueId: '',
    latitude: -0.389, // Libreville par défaut
    longitude: 9.454,
    radius: 5,
    estimatedDeliveryTime: 30
  })

  // Charger les boutiques
  useEffect(() => {
    const fetchBoutiques = async () => {
      try {
        const response = await authenticatedFetch('/api/boutiques')
        if (response.ok) {
          const data = await response.json()
          
          // L'API retourne directement un tableau, pas un objet { boutiques: [...] }
          if (Array.isArray(data)) {
            setBoutiques(data)
            console.log('✅ Boutiques chargées:', data.length)
            
            // Auto-sélectionner Intech Gabon si existe
            const intechGabon = data.find((b: any) => 
              b.name && b.name.toLowerCase().includes('intech') && b.name.toLowerCase().includes('gabon')
            )
            if (intechGabon) {
              console.log('✅ Intech Gabon trouvée:', intechGabon.name)
              setSelectedBoutique(intechGabon._id.toString())
              setFormData(prev => ({ ...prev, boutiqueId: intechGabon._id.toString() }))
            } else {
              console.log('ℹ️ Intech Gabon non trouvée dans:', data.map((b: any) => b.name))
            }
          } else if (data.boutiques && Array.isArray(data.boutiques)) {
            // Fallback si le format change
            setBoutiques(data.boutiques)
          } else {
            console.warn('⚠️ Format de réponse inattendu:', data)
            setBoutiques([])
          }
        } else {
          console.error('❌ Erreur API boutiques:', response.status)
          setBoutiques([])
        }
      } catch (error) {
        console.error('❌ Erreur lors du chargement des boutiques:', error)
        setBoutiques([])
      }
    }

    if (user?.email) {
      fetchBoutiques()
    }
  }, [user?.email, authenticatedFetch])

  // Charger les zones
  useEffect(() => {
    const fetchZones = async () => {
      try {
        const url = selectedBoutique 
          ? `/api/delivery-zones?boutiqueId=${selectedBoutique}`
          : '/api/delivery-zones'
        
        const response = await authenticatedFetch(url)
        if (response.ok) {
          const data = await response.json()
          setZones(data.zones)
        } else {
          console.error('❌ Erreur lors du chargement des zones:', response.status)
          if (response.status === 401) {
            console.error('Non autorisé - Vérifiez votre session')
          }
        }
      } catch (error) {
        console.error('❌ Erreur lors du chargement des zones:', error)
      } finally {
        setLoading(false)
      }
    }

    if (user?.email) {
      fetchZones()
    }
  }, [user?.email, selectedBoutique, authenticatedFetch])

  // Charger les zones du livreur si c'est un livreur
  useEffect(() => {
    const fetchDeliveryPersonZones = async () => {
      if (user?.role === 'LIVREUR') {
        try {
          // Pour les livreurs, on utilise l'API avec leur ID depuis le contexte
          // On doit obtenir l'ID depuis l'utilisateur connecté
          const token = localStorage.getItem('auth_token')
          if (token) {
            // Récupérer l'ID depuis le token ou utiliser user.id si disponible
            const userId = (user as any).id || (user as any)._id
            if (userId) {
              const response = await authenticatedFetch(`/api/delivery-zones/assign?deliveryPersonId=${userId}`)
              if (response.ok) {
                const data = await response.json()
                setDeliveryPersonZoneIds(data.zones?.map((z: any) => z._id) || [])
              }
            }
          }
        } catch (error) {
          console.error('Erreur lors du chargement des zones du livreur:', error)
        }
      }
    }
    
    if (user?.role === 'LIVREUR') {
      fetchDeliveryPersonZones()
    }
  }, [user, authenticatedFetch])

  // Charger les commandes pour la carte
  const fetchOrders = async (zoneIdFilter?: string) => {
    if (!showMapView) return
    
    // Vérifier que l'utilisateur est connecté
    if (!user) {
      console.warn('⚠️ Utilisateur non connecté, impossible de charger les commandes')
      return
    }

    try {
      let url = selectedBoutique
        ? `/api/delivery-zones/map-orders?boutiqueId=${selectedBoutique}`
        : '/api/delivery-zones/map-orders'
      
      if (zoneIdFilter) {
        url += `&zoneId=${zoneIdFilter}`
      }
      
      console.log('🔍 Chargement des commandes pour la carte:', url)
      console.log('   Utilisateur:', user.email, '- Rôle:', user.role)
      
      const response = await authenticatedFetch(url)
      if (response.ok) {
        const data = await response.json()
        console.log(`✅ ${data.orders.length} commandes chargées pour la carte`)
        console.log(`   - Avec coordonnées: ${data.withCoordinates}`)
        console.log(`   - Sans coordonnées: ${data.withoutCoordinates}`)
        setOrders(data.orders)
      } else {
        const errorText = await response.text()
        console.error('❌ Erreur API:', response.status)
        console.error('   Réponse:', errorText)
        if (response.status === 401) {
          console.error('Non autorisé - Vérifiez votre session')
          console.error('   Token présent:', localStorage.getItem('auth_token') ? 'Oui' : 'Non')
        }
      }
    } catch (error) {
      console.error('❌ Erreur lors du chargement des commandes:', error)
    }
  }

  useEffect(() => {
    if (user && showMapView) {
      fetchOrders()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showMapView, selectedBoutique, user])

  // Créer une zone
  const handleCreate = async () => {
    try {
      const response = await authenticatedFetch('/api/delivery-zones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          description: formData.description,
          color: formData.color,
          boutiqueId: formData.boutiqueId,
          center: {
            latitude: formData.latitude,
            longitude: formData.longitude
          },
          radius: formData.radius,
          estimatedDeliveryTime: formData.estimatedDeliveryTime
        })
      })

      if (response.ok) {
        alert('✅ Zone créée avec succès!')
        setShowCreateModal(false)
        // Recharger les zones
        const url = selectedBoutique 
          ? `/api/delivery-zones?boutiqueId=${selectedBoutique}`
          : '/api/delivery-zones'
        const refreshResponse = await authenticatedFetch(url)
        if (refreshResponse.ok) {
          const data = await refreshResponse.json()
          setZones(data.zones)
        }
        // Réinitialiser le formulaire
        setFormData({
          name: '',
          description: '',
          color: '#3B82F6',
          boutiqueId: formData.boutiqueId,
          latitude: -0.389,
          longitude: 9.454,
          radius: 5,
          estimatedDeliveryTime: 30
        })
      } else {
        const error = await response.json()
        alert(`❌ Erreur: ${error.error}`)
      }
    } catch (error) {
      console.error('Erreur:', error)
      alert('❌ Erreur lors de la création')
    }
  }

  // Modifier une zone
  const handleEdit = async () => {
    if (!selectedZone) return

    try {
      const response = await authenticatedFetch(`/api/delivery-zones/${selectedZone._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          description: formData.description,
          color: formData.color,
          center: {
            latitude: formData.latitude,
            longitude: formData.longitude
          },
          radius: formData.radius,
          estimatedDeliveryTime: formData.estimatedDeliveryTime
        })
      })

      if (response.ok) {
        alert('✅ Zone modifiée avec succès!')
        setShowEditModal(false)
        setSelectedZone(null)
        // Recharger les zones
        const url = selectedBoutique 
          ? `/api/delivery-zones?boutiqueId=${selectedBoutique}`
          : '/api/delivery-zones'
        const refreshResponse = await authenticatedFetch(url)
        if (refreshResponse.ok) {
          const data = await refreshResponse.json()
          setZones(data.zones)
        }
      } else {
        const error = await response.json()
        alert(`❌ Erreur: ${error.error}`)
      }
    } catch (error) {
      console.error('Erreur:', error)
      alert('❌ Erreur lors de la modification')
    }
  }

  // Supprimer une zone
  const handleDelete = async (zoneId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette zone?')) return

    try {
      const response = await authenticatedFetch(`/api/delivery-zones/${zoneId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        alert('✅ Zone supprimée')
        setZones(zones.filter(z => z._id !== zoneId))
      } else {
        const error = await response.json()
        alert(`❌ Erreur: ${error.error}`)
      }
    } catch (error) {
      console.error('Erreur:', error)
      alert('❌ Erreur lors de la suppression')
    }
  }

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
          <h1 className="text-3xl font-bold">Zones de Livraison</h1>
          <p className="text-base-content/70">Gérez les zones géographiques pour vos livreurs</p>
        </div>
        <div className="flex gap-2">
          <button 
            className={`btn ${showMapView ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setShowMapView(!showMapView)}
          >
            <MapPin className="w-4 h-4" />
            {showMapView ? 'Vue Liste' : 'Vue Carte'}
          </button>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus className="w-4 h-4" />
            Nouvelle Zone
          </button>
        </div>
      </div>

      {/* Filtre par boutique */}
      <div className="card bg-base-100 shadow">
        <div className="card-body">
          <div className="flex items-center gap-4">
            <label className="label">
              <span className="label-text font-semibold">Boutique:</span>
            </label>
            <select
              className="select select-bordered flex-1 max-w-xs"
              value={selectedBoutique}
              onChange={(e) => setSelectedBoutique(e.target.value)}
            >
              <option value="">Toutes les boutiques</option>
              {boutiques && boutiques.map(b => (
                <option key={b._id} value={b._id}>
                  {b.name}
                  {b.name.toLowerCase().includes('intech') && b.name.toLowerCase().includes('gabon') && ' 🇬🇦'}
                </option>
              ))}
            </select>
            {selectedBoutique && (
              <div className="badge badge-primary">
                {zones.length} zone{zones.length > 1 ? 's' : ''}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Vue Carte */}
      {showMapView && (
        <div className="card bg-base-100 shadow-xl">
          <div className="card-body p-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="card-title">
                <MapPin className="w-5 h-5" />
                Carte des Zones et Commandes
              </h2>
              <div className="flex gap-2">
                <select
                  className="select select-bordered select-sm"
                  onChange={(e) => {
                    const zoneId = e.target.value
                    fetchOrders(zoneId || undefined)
                  }}
                  defaultValue=""
                >
                  <option value="">Toutes les zones</option>
                  {zones.map(zone => (
                    <option key={zone._id} value={zone._id}>
                      {zone.name}
                    </option>
                  ))}
                </select>
                <button
                  className="btn btn-sm btn-outline"
                  onClick={() => fetchOrders()}
                  title="Recharger les commandes"
                >
                  🔄 Actualiser
                </button>
              </div>
            </div>
            <div className="mb-2 text-sm text-base-content/70">
              {orders.length} commande{orders.length > 1 ? 's' : ''} affichée{orders.length > 1 ? 's' : ''} sur la carte
            </div>
            <div style={{ height: '600px', width: '100%' }}>
              <DeliveryMapOptimized
                orders={orders.map(order => ({
                  ...order,
                  canTake: order.canTake // L'API map-orders retourne déjà canTake si c'est un livreur
                }))}
                zones={zones}
                center={zones.length > 0 ? zones[0].center : undefined}
                showZones={true}
                deliveryPersonZoneIds={deliveryPersonZoneIds}
                onOrderClick={(order) => {
                  console.log('Commande cliquée:', order)
                  // Vous pouvez ajouter une action ici
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Vue Liste */}
      {!showMapView && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {zones.map(zone => (
            <div key={zone._id} className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div 
                      className="w-4 h-4 rounded-full mt-1" 
                      style={{ backgroundColor: zone.color }}
                    />
                    <div>
                      <h3 className="card-title text-lg">{zone.name}</h3>
                      {zone.description && (
                        <p className="text-sm text-base-content/70">{zone.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="dropdown dropdown-end">
                    <label tabIndex={0} className="btn btn-ghost btn-sm btn-circle">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"></path>
                      </svg>
                    </label>
                    <ul tabIndex={0} className="dropdown-content menu p-2 shadow bg-base-100 rounded-box w-52 z-10">
                      <li>
                        <a onClick={() => {
                          setSelectedZone(zone)
                          setFormData({
                            name: zone.name,
                            description: zone.description || '',
                            color: zone.color,
                            boutiqueId: zone.boutiqueId,
                            latitude: zone.center.latitude,
                            longitude: zone.center.longitude,
                            radius: zone.radius || 5,
                            estimatedDeliveryTime: zone.estimatedDeliveryTime || 30
                          })
                          setShowEditModal(true)
                        }}>
                          <Edit className="w-4 h-4" />
                          Modifier
                        </a>
                      </li>
                      <li>
                        <a onClick={() => handleDelete(zone._id)} className="text-error">
                          <Trash2 className="w-4 h-4" />
                          Supprimer
                        </a>
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="divider my-2"></div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-base-content/70">
                      <MapPin className="w-4 h-4" />
                      Rayon
                    </span>
                    <span className="font-semibold">{zone.radius || 5} km</span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-base-content/70">
                      <Users className="w-4 h-4" />
                      Livreurs
                    </span>
                    <span className="font-semibold">{zone.deliveryPersonsCount}</span>
                  </div>

                  {/* Frais de livraison supprimés - varient selon le prix du produit */}

                  {zone.estimatedDeliveryTime && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 text-base-content/70">
                        <Clock className="w-4 h-4" />
                        Temps estimé
                      </span>
                      <span className="font-semibold">{zone.estimatedDeliveryTime} min</span>
                    </div>
                  )}
                </div>

                <div className="card-actions justify-end mt-4">
                  <div className={`badge ${zone.isActive ? 'badge-success' : 'badge-error'}`}>
                    {zone.isActive ? 'Active' : 'Inactive'}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {zones.length === 0 && !loading && (
        <div className="text-center py-12">
          <MapPin className="w-16 h-16 mx-auto text-base-content/30 mb-4" />
          <h3 className="text-xl font-bold mb-2">Aucune zone définie</h3>
          <p className="text-base-content/70 mb-4">
            Commencez par créer des zones de livraison pour organiser votre service
          </p>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus className="w-4 h-4" />
            Créer une zone
          </button>
        </div>
      )}

      {/* Modal Création */}
      {showCreateModal && (
        <dialog open className="modal">
          <div className="modal-box max-w-2xl">
            <h3 className="font-bold text-lg mb-4">Créer une nouvelle zone</h3>
            
            <div className="space-y-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Boutique *</span>
                </label>
                <select
                  className="select select-bordered"
                  value={formData.boutiqueId}
                  onChange={(e) => setFormData({ ...formData, boutiqueId: e.target.value })}
                  required
                >
                  <option value="">Sélectionnez une boutique</option>
                  {boutiques && boutiques.map(b => (
                    <option key={b._id} value={b._id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text">Nom de la zone *</span>
                </label>
                <input
                  type="text"
                  className="input input-bordered"
                  placeholder="Ex: Centre-ville Libreville"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text">Description</span>
                </label>
                <textarea
                  className="textarea textarea-bordered"
                  placeholder="Description de la zone..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Latitude *</span>
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    className="input input-bordered"
                    value={formData.latitude}
                    onChange={(e) => setFormData({ ...formData, latitude: parseFloat(e.target.value) })}
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Longitude *</span>
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    className="input input-bordered"
                    value={formData.longitude}
                    onChange={(e) => setFormData({ ...formData, longitude: parseFloat(e.target.value) })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Rayon (km)</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    className="input input-bordered"
                    value={formData.radius}
                    onChange={(e) => setFormData({ ...formData, radius: parseInt(e.target.value) })}
                  />
                  <label className="label">
                    <span className="label-text-alt">Rayon de couverture de la zone</span>
                  </label>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Temps estimé (min)</span>
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="180"
                    className="input input-bordered"
                    value={formData.estimatedDeliveryTime}
                    onChange={(e) => setFormData({ ...formData, estimatedDeliveryTime: parseInt(e.target.value) })}
                  />
                  <label className="label">
                    <span className="label-text-alt">Temps de livraison estimé</span>
                  </label>
                </div>
              </div>
              
              <div className="alert alert-info">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                <span>Les frais de livraison varient en fonction du prix du produit.</span>
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text">Couleur</span>
                </label>
                <input
                  type="color"
                  className="input input-bordered h-12"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                />
              </div>
            </div>

            <div className="modal-action">
              <button className="btn" onClick={() => setShowCreateModal(false)}>Annuler</button>
              <button 
                className="btn btn-primary" 
                onClick={handleCreate}
                disabled={!formData.name || !formData.boutiqueId}
              >
                Créer
              </button>
            </div>
          </div>
          <form method="dialog" className="modal-backdrop">
            <button onClick={() => setShowCreateModal(false)}>close</button>
          </form>
        </dialog>
      )}

      {/* Modal Modifier Zone */}
      {showEditModal && selectedZone && (
        <dialog className="modal modal-open">
          <div className="modal-box max-w-2xl">
            <h3 className="font-bold text-lg mb-4">✏️ Modifier la Zone</h3>
            
            <div className="space-y-4">
              <div className="alert alert-warning">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                <span>Boutique: <strong>{selectedZone.boutique?.name}</strong> (non modifiable)</span>
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text">Nom de la zone *</span>
                </label>
                <input
                  type="text"
                  className="input input-bordered"
                  placeholder="Ex: Centre-ville Libreville"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text">Description</span>
                </label>
                <textarea
                  className="textarea textarea-bordered"
                  placeholder="Description de la zone..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Latitude *</span>
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    className="input input-bordered"
                    value={formData.latitude}
                    onChange={(e) => setFormData({ ...formData, latitude: parseFloat(e.target.value) })}
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Longitude *</span>
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    className="input input-bordered"
                    value={formData.longitude}
                    onChange={(e) => setFormData({ ...formData, longitude: parseFloat(e.target.value) })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Rayon (km)</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    className="input input-bordered"
                    value={formData.radius}
                    onChange={(e) => setFormData({ ...formData, radius: parseInt(e.target.value) })}
                  />
                  <label className="label">
                    <span className="label-text-alt">Rayon de couverture de la zone</span>
                  </label>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Temps estimé (min)</span>
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="180"
                    className="input input-bordered"
                    value={formData.estimatedDeliveryTime}
                    onChange={(e) => setFormData({ ...formData, estimatedDeliveryTime: parseInt(e.target.value) })}
                  />
                  <label className="label">
                    <span className="label-text-alt">Temps de livraison estimé</span>
                  </label>
                </div>
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text">Couleur</span>
                </label>
                <input
                  type="color"
                  className="input input-bordered h-12"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                />
              </div>
            </div>

            <div className="modal-action">
              <button className="btn" onClick={() => {
                setShowEditModal(false)
                setSelectedZone(null)
              }}>Annuler</button>
              <button 
                className="btn btn-primary" 
                onClick={handleEdit}
                disabled={!formData.name}
              >
                ✅ Enregistrer
              </button>
            </div>
          </div>
          <form method="dialog" className="modal-backdrop">
            <button onClick={() => {
              setShowEditModal(false)
              setSelectedZone(null)
            }}>close</button>
          </form>
        </dialog>
      )}
      </div>
    </Wrapper>
  )
}

