"use client"
import React, { useState } from 'react'
import dynamic from 'next/dynamic'
import { MapPin, Navigation, Package, User, Phone, DollarSign, Clock } from 'lucide-react'

// Charger MapContainer dynamiquement pour éviter les problèmes SSR
const MapContainer = dynamic(
  () => import('react-leaflet').then((mod) => mod.MapContainer),
  { ssr: false }
)
const TileLayer = dynamic(
  () => import('react-leaflet').then((mod) => mod.TileLayer),
  { ssr: false }
)
const Marker = dynamic(
  () => import('react-leaflet').then((mod) => mod.Marker),
  { ssr: false }
)
const Popup = dynamic(
  () => import('react-leaflet').then((mod) => mod.Popup),
  { ssr: false }
)
const Circle = dynamic(
  () => import('react-leaflet').then((mod) => mod.Circle),
  { ssr: false }
)
const useMap = dynamic(
  () => import('react-leaflet').then((mod) => mod.useMap),
  { ssr: false }
)

// Import CSS Leaflet
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'

// Fixer les icônes par défaut de Leaflet
import icon from 'leaflet/dist/images/marker-icon.png'
import iconShadow from 'leaflet/dist/images/marker-shadow.png'

let DefaultIcon = L.icon({
  iconUrl: icon.src,
  shadowUrl: iconShadow.src,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
})

L.Marker.prototype.options.icon = DefaultIcon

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
  canTake?: boolean // Indique si le livreur peut prendre cette commande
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
  deliveryPersonZoneIds?: string[] // IDs des zones assignées au livreur (pour afficher les commandes prenables)
}

// Composant pour les labels de zones (noms des quartiers)
function ZoneLabel({ zone }: { zone: Zone }) {
  const labelIcon = L.divIcon({
    className: 'zone-label',
    html: `
      <div style="
        background-color: ${zone.color};
        color: white;
        padding: 6px 12px;
        border-radius: 6px;
        font-weight: bold;
        font-size: 13px;
        white-space: nowrap;
        box-shadow: 0 3px 6px rgba(0,0,0,0.4);
        border: 2px solid white;
        text-shadow: 1px 1px 2px rgba(0,0,0,0.5);
      ">
        ${zone.name}
      </div>
    `,
    iconSize: [120, 35],
    iconAnchor: [60, 17],
    className: 'zone-label-div',
    pane: 'overlayPane'
  })

  return (
    <Marker 
      position={[zone.center.latitude, zone.center.longitude]} 
      icon={labelIcon} 
      zIndexOffset={1000}
      interactive={false}
    />
  )
}

// Composant pour les marqueurs personnalisés
function CustomMarker({ order, onOrderClick }: { order: Order; onOrderClick?: (order: Order) => void }) {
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

  // Si la commande peut être prise (dans la zone du livreur) et n'est pas déjà assignée
  const canTake = order.canTake && !order.deliveryPerson
  const borderColor = canTake ? '#10B981' : order.deliveryPerson ? '#F59E0B' : '#6B7280'
  const borderWidth = canTake ? 3 : 2

  const customIcon = L.divIcon({
    className: 'custom-marker',
    html: `
      <div style="
        position: relative;
      ">
        <div style="
          background-color: ${iconColor};
          width: 32px;
          height: 32px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          border: ${borderWidth}px solid ${borderColor};
          box-shadow: 0 2px 4px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <span style="transform: rotate(45deg); font-size: 16px;">${iconHtml}</span>
        </div>
        ${canTake ? `
          <div style="
            position: absolute;
            top: -8px;
            right: -8px;
            background-color: #10B981;
            color: white;
            border-radius: 50%;
            width: 18px;
            height: 18px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 10px;
            font-weight: bold;
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
            border: 2px solid white;
          ">
            ✓
          </div>
        ` : ''}
      </div>
    `,
    iconSize: canTake ? [40, 40] : [32, 32],
    iconAnchor: canTake ? [20, 40] : [16, 32],
    popupAnchor: [0, canTake ? -40 : -32]
  })

  return (
    <Marker position={[order.latitude, order.longitude]} icon={customIcon}>
      <Popup maxWidth={300} className="custom-popup">
        <div className="p-3 min-w-[250px]">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-lg">Commande #{order.orderNumber}</h3>
            <span className={`badge badge-sm ${getStatusBadgeClass(order.status)}`}>
              {getStatusLabel(order.status)}
            </span>
          </div>
          
          {order.client && (
            <div className="mb-2">
              <div className="flex items-center gap-2 text-sm">
                <User className="w-4 h-4" />
                <strong>{order.client.firstName} {order.client.lastName}</strong>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600 ml-6">
                <Phone className="w-3 h-3" />
                {order.client.phone}
              </div>
            </div>
          )}
          
          {order.deliveryPerson && (
            <div className="mb-2">
              <div className="flex items-center gap-2 text-sm">
                <Navigation className="w-4 h-4" />
                Livreur: {order.deliveryPerson.firstName} {order.deliveryPerson.lastName}
              </div>
            </div>
          )}
          
          {order.deliveryAddress && (
            <div className="mb-2">
              <div className="flex items-start gap-2 text-sm text-gray-600">
                <MapPin className="w-4 h-4 mt-0.5" />
                <span>{order.deliveryAddress}</span>
              </div>
            </div>
          )}
          
          <div className="flex items-center justify-between mt-3 pt-3 border-t">
            <div className="flex items-center gap-1 font-bold text-lg">
              <DollarSign className="w-5 h-5" />
              {order.totalAmount.toLocaleString()} FCFA
            </div>
            {onOrderClick && (
              <button 
                className="btn btn-xs btn-primary" 
                onClick={() => onOrderClick(order)}
              >
                Voir détails
              </button>
            )}
          </div>
          
          {order.zone && (
            <div className="mt-2 text-xs">
              <span 
                className="badge badge-outline" 
                style={{ borderColor: order.zone.color, color: order.zone.color }}
              >
                Zone: {order.zone.name}
              </span>
            </div>
          )}
          
          {order.canTake !== undefined && (
            <div className="mt-2">
              {order.canTake ? (
                <div className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded flex items-center gap-1">
                  <span>✓</span>
                  <span>Vous pouvez prendre cette commande</span>
                </div>
              ) : !order.deliveryPerson && (
                <div className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded flex items-center gap-1">
                  <span>ℹ️</span>
                  <span>Cette commande n'est pas dans votre zone</span>
                </div>
              )}
            </div>
          )}
        </div>
      </Popup>
    </Marker>
  )
}

export default function DeliveryMapOptimized({
  orders,
  zones = [],
  center = { latitude: -0.389, longitude: 9.454 }, // Libreville, Gabon par défaut
  zoom = 12,
  showZones = true,
  onOrderClick,
  deliveryPersonZoneIds = []
}: DeliveryMapProps) {
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)

  const handleOrderClick = (order: Order) => {
    setSelectedOrder(order)
    if (onOrderClick) {
      onOrderClick(order)
    }
  }

  return (
    <div className="relative w-full h-full" style={{ minHeight: '500px' }}>
      <MapContainer
        center={[center.latitude, center.longitude]}
        zoom={zoom}
        style={{ height: '100%', width: '100%', borderRadius: '0.5rem' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | &copy; <a href="https://www.mapbox.com/about/maps/">Mapbox</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* Afficher les zones avec leurs noms */}
        {showZones && zones.map(zone => (
          <React.Fragment key={zone._id}>
            <Circle
              center={[zone.center.latitude, zone.center.longitude]}
              radius={(zone.radius || 5) * 1000}
              pathOptions={{
                color: zone.color,
                fillColor: zone.color,
                fillOpacity: 0.2,
                weight: 2
              }}
            >
              <Popup>
                <div className="p-2">
                  <h3 className="font-bold text-lg">{zone.name}</h3>
                  <p className="text-sm">Rayon: {zone.radius || 5} km</p>
                </div>
              </Popup>
            </Circle>
            {/* Label avec le nom de la zone (quartier) */}
            <ZoneLabel zone={zone} />
          </React.Fragment>
        ))}
        
        {/* Afficher les commandes */}
        {orders.map(order => (
          <CustomMarker 
            key={order._id} 
            order={order} 
            onOrderClick={handleOrderClick}
          />
        ))}
      </MapContainer>
      
      {/* Légende */}
      <div className="absolute bottom-4 right-4 bg-white p-4 rounded-lg shadow-lg z-[1000] max-w-xs">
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
          {deliveryPersonZoneIds.length > 0 && (
            <>
              <div className="mt-2 pt-2 border-t"></div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-green-500 border-2 border-green-600"></div>
                <span>Vous pouvez prendre</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-blue-500 border-2 border-gray-400"></div>
                <span>Hors de votre zone</span>
              </div>
            </>
          )}
        </div>
        
        <div className="mt-3 pt-3 border-t text-xs text-gray-600">
          <strong>{orders.length}</strong> commande{orders.length > 1 ? 's' : ''} sur la carte
          {zones.length > 0 && (
            <>
              <br />
              <strong>{zones.length}</strong> zone{zones.length > 1 ? 's' : ''} de livraison
            </>
          )}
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

