"use client"
import React, { useEffect, useRef, useState } from 'react'
import { MapPin, Navigation, Package, User, Phone, DollarSign, Clock } from 'lucide-react'

// Nous allons charger Leaflet dynamiquement côté client uniquement
declare global {
  interface Window {
    L: any
  }
}

interface Order {
  _id: string
  orderNumber: string
  status: string
  totalAmount: number
  deliveryAddress?: string
  latitude: number
  longitude: number
  client?: {
    _id: string
    firstName: string
    lastName: string
    phone: string
    address?: string
  }
  deliveryPerson?: {
    _id: string
    firstName: string
    lastName: string
    phone: string
  }
  zone?: {
    _id: string
    name: string
    color: string
  }
  createdAt: string
  deliveredAt?: string
}

interface Zone {
  _id: string
  name: string
  color: string
  center: {
    latitude: number
    longitude: number
  }
  radius?: number
  boundaries?: any
}

interface DeliveryMapProps {
  orders: Order[]
  zones?: Zone[]
  center?: { latitude: number; longitude: number }
  zoom?: number
  showZones?: boolean
  onOrderClick?: (order: Order) => void
}

export default function DeliveryMap({
  orders,
  zones = [],
  center = { latitude: -0.389, longitude: 9.454 }, // Libreville, Gabon par défaut
  zoom = 12,
  showZones = true,
  onOrderClick
}: DeliveryMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<any>(null)
  const [leafletLoaded, setLeafletLoaded] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const markersRef = useRef<any[]>([])
  const zonesLayersRef = useRef<any[]>([])

  // Charger Leaflet dynamiquement
  useEffect(() => {
    console.log('🗺️ Chargement de Leaflet...')
    
    // Vérifier si Leaflet est déjà chargé
    if (typeof window !== 'undefined' && window.L) {
      console.log('✅ Leaflet déjà chargé')
      setLeafletLoaded(true)
      return
    }

    // Charger le CSS de Leaflet
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
    link.onload = () => console.log('✅ CSS Leaflet chargé')
    link.onerror = () => console.error('❌ Erreur chargement CSS Leaflet')
    document.head.appendChild(link)

    // Charger le JS de Leaflet
    const script = document.createElement('script')
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
    script.async = true
    script.onload = () => {
      console.log('✅ JS Leaflet chargé')
      setLeafletLoaded(true)
    }
    script.onerror = () => {
      console.error('❌ Erreur chargement JS Leaflet')
    }
    document.head.appendChild(script)

    return () => {
      if (link.parentNode) link.parentNode.removeChild(link)
      if (script.parentNode) script.parentNode.removeChild(script)
    }
  }, [])

  // Initialiser la carte
  useEffect(() => {
    if (!leafletLoaded || !mapRef.current || map) {
      console.log('⏸️ Initialisation carte en attente:', { leafletLoaded, hasMapRef: !!mapRef.current, hasMap: !!map })
      return
    }

    console.log('🗺️ Initialisation de la carte...')
    const L = window.L

    if (!L) {
      console.error('❌ window.L non disponible')
      return
    }

    try {
      // Créer la carte
      console.log('📍 Création carte au centre:', center)
      const newMap = L.map(mapRef.current).setView([center.latitude, center.longitude], zoom)

      // Ajouter les tuiles OpenStreetMap
      console.log('🗺️ Ajout des tuiles OpenStreetMap...')
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
      }).addTo(newMap)

      setMap(newMap)
      console.log('✅ Carte créée avec succès')
    } catch (error) {
      console.error('❌ Erreur création carte:', error)
    }

    // Cleanup
    return () => {
      if (map) {
        console.log('🧹 Nettoyage de la carte')
        map.remove()
      }
    }
  }, [leafletLoaded, center.latitude, center.longitude, zoom, map])

  // Afficher les zones
  useEffect(() => {
    if (!map || !leafletLoaded || !showZones) return

    const L = window.L

    // Supprimer les anciennes zones
    zonesLayersRef.current.forEach(layer => map.removeLayer(layer))
    zonesLayersRef.current = []

    zones.forEach(zone => {
      // Dessiner un cercle pour chaque zone
      const circle = L.circle([zone.center.latitude, zone.center.longitude], {
        color: zone.color,
        fillColor: zone.color,
        fillOpacity: 0.2,
        radius: (zone.radius || 5) * 1000 // Convertir km en mètres
      }).addTo(map)

      // Ajouter un popup
      circle.bindPopup(`
        <div class="p-2">
          <h3 class="font-bold text-lg">${zone.name}</h3>
          <p class="text-sm">Rayon: ${zone.radius || 5} km</p>
        </div>
      `)

      zonesLayersRef.current.push(circle)
    })
  }, [map, leafletLoaded, zones, showZones])

  // Afficher les commandes
  useEffect(() => {
    if (!map || !leafletLoaded) return

    const L = window.L

    // Supprimer les anciens marqueurs
    markersRef.current.forEach(marker => map.removeLayer(marker))
    markersRef.current = []

    orders.forEach(order => {
      // Choisir l'icône selon le statut
      let iconColor = '#3B82F6' // Bleu par défaut
      let iconHtml = '📦'

      switch (order.status) {
        case 'DELIVERED':
        case 'PAID':
        case 'CLOSED':
          iconColor = '#10B981' // Vert
          iconHtml = '✅'
          break
        case 'IN_TRANSIT':
        case 'PICKED_UP':
          iconColor = '#F59E0B' // Orange
          iconHtml = '🚚'
          break
        case 'CANCELLED':
          iconColor = '#EF4444' // Rouge
          iconHtml = '❌'
          break
      }

      // Créer un marqueur personnalisé
      const customIcon = L.divIcon({
        className: 'custom-marker',
        html: `
          <div style="
            background-color: ${iconColor};
            width: 32px;
            height: 32px;
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            border: 2px solid white;
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            <span style="transform: rotate(45deg); font-size: 16px;">${iconHtml}</span>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -32]
      })

      const marker = L.marker([order.latitude, order.longitude], {
        icon: customIcon
      }).addTo(map)

      // Créer le contenu du popup
      const popupContent = `
        <div class="p-3 min-w-[250px]">
          <div class="flex items-center justify-between mb-2">
            <h3 class="font-bold text-lg">Commande #${order.orderNumber}</h3>
            <span class="badge badge-sm ${getStatusBadgeClass(order.status)}">${getStatusLabel(order.status)}</span>
          </div>
          
          ${order.client ? `
            <div class="mb-2">
              <div class="flex items-center gap-2 text-sm">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                </svg>
                <strong>${order.client.firstName} ${order.client.lastName}</strong>
              </div>
              <div class="flex items-center gap-2 text-sm text-gray-600 ml-6">
                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path>
                </svg>
                ${order.client.phone}
              </div>
            </div>
          ` : ''}
          
          ${order.deliveryPerson ? `
            <div class="mb-2">
              <div class="flex items-center gap-2 text-sm">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path>
                </svg>
                Livreur: ${order.deliveryPerson.firstName} ${order.deliveryPerson.lastName}
              </div>
            </div>
          ` : ''}
          
          ${order.deliveryAddress ? `
            <div class="mb-2">
              <div class="flex items-start gap-2 text-sm text-gray-600">
                <svg class="w-4 h-4 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
                </svg>
                <span>${order.deliveryAddress}</span>
              </div>
            </div>
          ` : ''}
          
          <div class="flex items-center justify-between mt-3 pt-3 border-t">
            <div class="flex items-center gap-1 font-bold text-lg">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              ${order.totalAmount.toLocaleString()} FCFA
            </div>
            ${onOrderClick ? `
              <button class="btn btn-xs btn-primary" onclick="window.orderClickHandler('${order._id}')">
                Voir détails
              </button>
            ` : ''}
          </div>
          
          ${order.zone ? `
            <div class="mt-2 text-xs">
              <span class="badge badge-outline" style="border-color: ${order.zone.color}; color: ${order.zone.color}">
                Zone: ${order.zone.name}
              </span>
            </div>
          ` : ''}
        </div>
      `

      marker.bindPopup(popupContent, {
        maxWidth: 300,
        className: 'custom-popup'
      })

      marker.on('click', () => {
        setSelectedOrder(order)
      })

      markersRef.current.push(marker)
    })

    // Ajuster la vue pour afficher tous les marqueurs
    if (orders.length > 0) {
      const bounds = L.latLngBounds(orders.map(o => [o.latitude, o.longitude]))
      map.fitBounds(bounds, { padding: [50, 50] })
    }

    // Handler global pour les clics sur les boutons dans les popups
    if (onOrderClick) {
      (window as any).orderClickHandler = (orderId: string) => {
        const order = orders.find(o => o._id === orderId)
        if (order) {
          onOrderClick(order)
        }
      }
    }
  }, [map, leafletLoaded, orders, onOrderClick])

  return (
    <div className="relative w-full h-full" style={{ minHeight: '500px' }}>
      <div ref={mapRef} className="w-full h-full rounded-lg" style={{ height: '100%', width: '100%' }} />
      
      {!leafletLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-base-200 rounded-lg">
          <div className="text-center">
            <div className="loading loading-spinner loading-lg"></div>
            <p className="mt-4">Chargement de la carte...</p>
          </div>
        </div>
      )}
      
      {/* Légende */}
      <div className="absolute bottom-4 right-4 bg-white p-4 rounded-lg shadow-lg z-[1000]">
        <h4 className="font-bold mb-2">Légende</h4>
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-xl">📦</span>
            <span>En attente</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🚚</span>
            <span>En transit</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xl">✅</span>
            <span>Livré</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xl">❌</span>
            <span>Annulé</span>
          </div>
        </div>
        
        <div className="mt-3 pt-3 border-t text-xs text-gray-600">
          <strong>{orders.length}</strong> commande{orders.length > 1 ? 's' : ''} sur la carte
        </div>
      </div>
    </div>
  )
}

// Fonctions helper pour les badges de statut
function getStatusBadgeClass(status: string): string {
  switch (status) {
    case 'DELIVERED':
    case 'PAID':
    case 'CLOSED':
      return 'badge-success'
    case 'IN_TRANSIT':
    case 'PICKED_UP':
      return 'badge-warning'
    case 'CANCELLED':
      return 'badge-error'
    default:
      return 'badge-info'
  }
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    'REQUESTED': 'Demandée',
    'CONFIRMED': 'Confirmée',
    'PREPARING': 'En préparation',
    'READY': 'Prête',
    'PICKED_UP': 'Récupérée',
    'IN_TRANSIT': 'En transit',
    'DELIVERED': 'Livrée',
    'PAID': 'Payée',
    'CLOSED': 'Clôturée',
    'CANCELLED': 'Annulée'
  }
  return labels[status] || status
}

