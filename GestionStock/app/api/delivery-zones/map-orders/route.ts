import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { ObjectId } from 'mongodb'
import { requireAuth } from '@/lib/auth'

// GET - Récupérer les commandes avec coordonnées pour affichage sur la carte
export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()

    // Vérifier l'authentification avec gestion d'erreur
    let user
    try {
      user = await requireAuth(request)
    } catch (authError: any) {
      console.error('❌ Erreur d\'authentification dans map-orders:', authError.message)
      console.error('   Headers Authorization:', request.headers.get('authorization') ? 'Présent' : 'Absent')
      console.error('   Cookie auth_token:', request.cookies.get('auth_token') ? 'Présent' : 'Absent')
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const boutiqueId = searchParams.get('boutiqueId')
    const deliveryPersonId = searchParams.get('deliveryPersonId')
    const zoneId = searchParams.get('zoneId')
    const status = searchParams.get('status')
    const date = searchParams.get('date') // Format: YYYY-MM-DD

    let query: any = {}

    // Filtrer par boutique
    if (boutiqueId) {
      query.boutiqueId = new ObjectId(boutiqueId)
    } else if (user.boutiqueId && user.role !== 'ADMIN') {
      query.boutiqueId = new ObjectId(user.boutiqueId)
    }

    // Filtrer par livreur
    if (deliveryPersonId) {
      query.assignedToId = new ObjectId(deliveryPersonId)
    } else if (user.role === 'LIVREUR') {
      query.assignedToId = new ObjectId(user.id)
    }

    // Filtrer par statut
    if (status) {
      query.status = status
    }

    // Filtrer par date
    if (date) {
      const startDate = new Date(date)
      startDate.setHours(0, 0, 0, 0)
      const endDate = new Date(date)
      endDate.setHours(23, 59, 59, 999)
      query.createdAt = { $gte: startDate, $lte: endDate }
    }

    // Fonction helper pour calculer la distance entre deux points (formule de Haversine)
    const calculateDistance = (
      lat1: number,
      lon1: number,
      lat2: number,
      lon2: number
    ): number => {
      const R = 6371 // Rayon de la Terre en km
      const dLat = (lat2 - lat1) * Math.PI / 180
      const dLon = (lon2 - lon1) * Math.PI / 180
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) *
        Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2)
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
      return R * c
    }

    // Récupérer les zones du livreur si c'est un livreur
    let deliveryPersonZones: any[] = []
    if (user.role === 'LIVREUR' && user.id) {
      const deliveryPerson = await mongoClient.users.findOne({ 
        _id: new ObjectId(user.id),
        role: 'LIVREUR'
      })
      
      if (deliveryPerson && deliveryPerson.deliveryZoneIds && deliveryPerson.deliveryZoneIds.length > 0) {
        deliveryPersonZones = await mongoClient.deliveryZones.find({
          _id: { $in: deliveryPerson.deliveryZoneIds },
          isActive: true
        }).toArray()
      }
    }

    // Récupérer les commandes
    const orders = await mongoClient.orders.find(query).toArray()

    // Enrichir avec client, boutique, livreur
    const enrichedOrders = await Promise.all(
      orders.map(async (order) => {
        const client = order.clientId 
          ? await mongoClient.clients.findOne({ _id: order.clientId })
          : null

        const boutique = await mongoClient.boutiques.findOne({ _id: order.boutiqueId })

        const deliveryPerson = order.assignedToId
          ? await mongoClient.users.findOne({ _id: order.assignedToId })
          : null

        // Déterminer les coordonnées à utiliser (commande ou client)
        const latitude = order.latitude || client?.latitude
        const longitude = order.longitude || client?.longitude

        // Si pas de coordonnées, ne pas inclure dans la carte
        if (!latitude || !longitude) {
          return null
        }

        // Déterminer la zone de la commande - vérifier toutes les zones de la boutique
        let orderZone = null
        
        // Récupérer toutes les zones de la boutique pour déterminer à quelle zone appartient la commande
        const zones = await mongoClient.deliveryZones.find({
          boutiqueId: order.boutiqueId,
          isActive: true
        }).toArray()

        // Chercher dans quelle zone se trouve la commande
        for (const zone of zones) {
          const distance = calculateDistance(
            latitude,
            longitude,
            zone.center.latitude,
            zone.center.longitude
          )
          if (distance <= (zone.radius || 5)) {
            orderZone = {
              _id: zone._id.toString(),
              name: zone.name,
              color: zone.color
            }
            break // Prendre la première zone qui correspond
          }
        }

        // Si un filtre zoneId est spécifié, ne retourner que les commandes de cette zone
        if (zoneId) {
          if (orderZone?._id !== zoneId) {
            return null // Exclure cette commande si elle n'est pas dans la zone filtrée
          }
        }

        // Calculer si le livreur peut prendre cette commande
        let canTake = false
        if (user.role === 'LIVREUR' && deliveryPersonZones.length > 0 && !order.assignedToId && latitude && longitude) {
          for (const zone of deliveryPersonZones) {
            // Vérifier que la zone appartient à la boutique de la commande
            if (order.boutiqueId && zone.boutiqueId.toString() === order.boutiqueId.toString()) {
              const distance = calculateDistance(
                latitude,
                longitude,
                zone.center.latitude,
                zone.center.longitude
              )
              
              if (distance <= (zone.radius || 5)) {
                canTake = true
                break
              }
            }
          }
        }

        return {
          _id: order._id.toString(),
          orderNumber: order.orderNumber,
          status: order.status,
          totalAmount: order.totalAmount,
          deliveryAddress: order.deliveryAddress,
          latitude,
          longitude,
          client: client ? {
            _id: client._id.toString(),
            firstName: client.firstName,
            lastName: client.lastName,
            phone: client.phone,
            address: client.address
          } : null,
          boutique: boutique ? {
            _id: boutique._id.toString(),
            name: boutique.name
          } : null,
          deliveryPerson: deliveryPerson ? {
            _id: deliveryPerson._id.toString(),
            firstName: deliveryPerson.firstName,
            lastName: deliveryPerson.lastName,
            phone: deliveryPerson.phone
          } : null,
          zone: orderZone,
          canTake: user.role === 'LIVREUR' ? canTake : undefined, // Seulement pour les livreurs
          createdAt: order.createdAt.toISOString(),
          deliveredAt: order.deliveredAt?.toISOString()
        }
      })
    )

    // Filtrer les commandes sans coordonnées
    const validOrders = enrichedOrders.filter(order => order !== null)

    // Filtrer par zone si demandé (déjà fait dans la boucle ci-dessus)
    const filteredOrders = validOrders

    return NextResponse.json({
      orders: filteredOrders,
      total: filteredOrders.length,
      withCoordinates: filteredOrders.length,
      withoutCoordinates: enrichedOrders.length - filteredOrders.length
    })
  } catch (error: any) {
    console.error('Erreur lors de la récupération des commandes pour la carte:', error)
    
    // Si c'est une erreur d'authentification, retourner 401
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json({ error: 'Erreur serveur', details: error.message }, { status: 500 })
  }
}

// Fonction pour calculer la distance entre deux points (formule de Haversine)
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371 // Rayon de la Terre en km
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) *
    Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

