import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { OrderStatus, UserRole } from '@/lib/models';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { id } = await params
    const body = await request.json()
    const { assignmentType, deliveryPersonId, zone } = body

    console.log('Assignation de commande:', { id, assignmentType, deliveryPersonId, zone })

    // Vérifier les permissions
    // - ADMIN et GESTIONNAIRE_STOCK peuvent assigner à n'importe qui
    // - LIVREUR peut seulement prendre des commandes pour lui-même (MANUAL)
    if (assignmentType === 'MANUAL' && deliveryPersonId && deliveryPersonId === user.id) {
      // Livreur prenant une commande pour lui-même - autoriser
    } else if (user.role !== 'ADMIN' && user.role !== 'GESTIONNAIRE_STOCK' && user.role !== 'GESTIONNAIRE_BOUTIQUE') {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      )
    }

    const orderObjectId = new ObjectId(id)
    const order = await mongoClient.orders.findOne({ _id: orderObjectId })

    if (!order) {
      console.log('Commande non trouvée:', id)
      return NextResponse.json(
        { error: 'Commande non trouvée' },
        { status: 404 }
      )
    }

    console.log('Commande trouvée:', { 
      id: order._id.toString(), 
      status: order.status, 
      assignedToId: order.assignedToId 
    })

    // Vérifier que la commande peut être assignée
    if (order.status === OrderStatus.CANCELLED || order.status === OrderStatus.DELIVERED || order.status === OrderStatus.CLOSED) {
      return NextResponse.json(
        { error: 'Cette commande ne peut plus être assignée' },
        { status: 400 }
      )
    }

    // Vérifier si la commande est déjà assignée
    if (order.assignedToId) {
      return NextResponse.json(
        { error: 'Cette commande est déjà assignée à un livreur' },
        { status: 400 }
      )
    }

    let assignedDeliveryPerson = null
    const orderItems = await mongoClient.orderItems.find({ orderId: order._id }).toArray()

    const ensureDeliveryPersonHasRequiredStock = async (deliveryPersonId: ObjectId) => {
      if (orderItems.length === 0) {
        return { ok: true }
      }

      const stocks = await mongoClient.deliveryPersonStocks.find({
        deliveryPersonId
      }).toArray()

      const stockMap = new Map(
        stocks.map((stock) => [stock.warehouseProductId.toString(), stock])
      )

      const shortages: {
        warehouseProductId: ObjectId
        required: number
        available: number
      }[] = []

      for (const item of orderItems) {
        const stock = stockMap.get(item.warehouseProductId.toString())
        const available = stock ? (stock.quantity - (stock.reservedQuantity || 0)) : 0
        if (available < item.quantity) {
          shortages.push({
            warehouseProductId: item.warehouseProductId,
            required: item.quantity,
            available
          })
        }
      }

      if (shortages.length === 0) {
        return { ok: true }
      }

      const productIds = shortages.map((s) => s.warehouseProductId)
      const products = await mongoClient.warehouseProducts.find({
        _id: { $in: productIds }
      }).toArray()

      const details = shortages.map((shortage) => {
        const product = products.find((p) => p._id.equals(shortage.warehouseProductId))
        const name = product?.name || 'Produit'
        return `${name}: ${shortage.available}/${shortage.required}`
      })

      return {
        ok: false,
        message: `Stock insuffisant pour cette commande (${details.join(', ')})`
      }
    }

    const pickDeliveryPersonWithStock = async (candidates: any[]) => {
      for (const candidate of candidates) {
        const stockCheck = await ensureDeliveryPersonHasRequiredStock(candidate._id)
        if (stockCheck.ok) {
          return { deliveryPerson: candidate }
        }
      }
      return { deliveryPerson: null }
    }

    // Fonction helper pour calculer la distance entre deux points (formule de Haversine)
    const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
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

    switch (assignmentType) {
      case 'MANUAL':
        if (!deliveryPersonId) {
          return NextResponse.json(
            { error: 'ID du livreur requis pour l\'assignation manuelle' },
            { status: 400 }
          )
        }
        assignedDeliveryPerson = await mongoClient.users.findOne({ 
          _id: new ObjectId(deliveryPersonId), 
          role: UserRole.LIVREUR 
        })
        
        if (!assignedDeliveryPerson) {
          return NextResponse.json(
            { error: 'Livreur non trouvé' },
            { status: 404 }
          )
        }

        const stockCheck = await ensureDeliveryPersonHasRequiredStock(assignedDeliveryPerson._id)
        if (!stockCheck.ok) {
          return NextResponse.json(
            { error: stockCheck.message },
            { status: 400 }
          )
        }
        
        // Vérifier que le livreur appartient à la boutique de la commande
        if (assignedDeliveryPerson.boutiqueId?.toString() !== order.boutiqueId?.toString()) {
          return NextResponse.json(
            { error: 'Le livreur n\'appartient pas à la boutique de cette commande' },
            { status: 400 }
          )
        }
        
        // Si c'est un livreur qui prend la commande lui-même (user.role === 'LIVREUR')
        // Vérifier que la commande est dans une de ses zones assignées
        if (user.role === 'LIVREUR' && assignedDeliveryPerson.deliveryZoneIds && assignedDeliveryPerson.deliveryZoneIds.length > 0) {
          // Récupérer les coordonnées de la commande
          const orderLat = order.latitude
          const orderLon = order.longitude
          
          // Si pas de coordonnées, récupérer depuis le client
          let finalLat = orderLat
          let finalLon = orderLon
          
          if (!finalLat || !finalLon) {
            const client = await mongoClient.clients.findOne({ _id: order.clientId })
            if (client) {
              finalLat = client.latitude
              finalLon = client.longitude
            }
          }
          
          if (!finalLat || !finalLon) {
            return NextResponse.json(
              { error: 'Cette commande n\'a pas de coordonnées géographiques' },
              { status: 400 }
            )
          }
          
          // Récupérer les zones du livreur
          const deliveryPersonZones = await mongoClient.deliveryZones.find({
            _id: { $in: assignedDeliveryPerson.deliveryZoneIds },
            boutiqueId: order.boutiqueId,
            isActive: true
          }).toArray()
          
          if (deliveryPersonZones.length === 0) {
            return NextResponse.json(
              { error: 'Vous n\'avez aucune zone assignée pour cette boutique' },
              { status: 400 }
            )
          }
          
          // Vérifier si la commande est dans une des zones du livreur
          let orderInZone = false
          for (const zone of deliveryPersonZones) {
            const distance = calculateDistance(
              finalLat,
              finalLon,
              zone.center.latitude,
              zone.center.longitude
            )
            
            if (distance <= (zone.radius || 5)) {
              orderInZone = true
              break
            }
          }
          
          if (!orderInZone) {
            return NextResponse.json(
              { error: 'Cette commande n\'est pas dans une de vos zones assignées. Vous pouvez la voir mais pas la prendre.' },
              { status: 403 }
            )
          }
        }
        break

      case 'RANDOM':
        // Assignation aléatoire
        const availableDeliveryPersons = await mongoClient.users.find({ 
          role: UserRole.LIVREUR,
          isActive: true,
          boutiqueId: order.boutiqueId
        }).toArray()
        
        if (availableDeliveryPersons.length === 0) {
          return NextResponse.json(
            { error: 'Aucun livreur disponible pour cette boutique' },
            { status: 400 }
          )
        }
        
        const shuffled = [...availableDeliveryPersons]
        shuffled.sort(() => Math.random() - 0.5)
        const picked = await pickDeliveryPersonWithStock(shuffled)
        if (!picked.deliveryPerson) {
          return NextResponse.json(
            { error: 'Aucun livreur ne possède le stock nécessaire pour cette commande' },
            { status: 400 }
          )
        }
        assignedDeliveryPerson = picked.deliveryPerson
        break

      case 'ZONE_BASED':
        // Assignation basée sur la zone (logique simplifiée)
        const zoneDeliveryPersons = await mongoClient.users.find({ 
          role: UserRole.LIVREUR,
          isActive: true,
          boutiqueId: order.boutiqueId
        }).toArray()
        
        if (zoneDeliveryPersons.length === 0) {
          return NextResponse.json(
            { error: 'Aucun livreur disponible pour cette zone' },
            { status: 400 }
          )
        }
        
        const pickedZoneDelivery = await pickDeliveryPersonWithStock(zoneDeliveryPersons)
        if (!pickedZoneDelivery.deliveryPerson) {
          return NextResponse.json(
            { error: 'Aucun livreur ne possède le stock nécessaire pour cette zone' },
            { status: 400 }
          )
        }
        assignedDeliveryPerson = pickedZoneDelivery.deliveryPerson
        break

      case 'AVAILABILITY_BASED':
        // Assignation basée sur la disponibilité
        const availabilityDeliveryPersons = await mongoClient.users.find({
          role: UserRole.LIVREUR,
          isActive: true,
          boutiqueId: order.boutiqueId
        }).toArray()
        
        // Trouver le livreur avec le moins de commandes en cours
        let leastBusyDeliveryPerson = null
        let minOrders = Infinity

        for (const deliveryPerson of availabilityDeliveryPersons) {
          const stockCheck = await ensureDeliveryPersonHasRequiredStock(deliveryPerson._id)
          if (!stockCheck.ok) {
            continue
          }

          const activeOrders = await mongoClient.orders.countDocuments({
            assignedToId: deliveryPerson._id,
            status: { $in: [OrderStatus.PICKED_UP, OrderStatus.IN_TRANSIT] }
          })

          if (activeOrders < minOrders) {
            minOrders = activeOrders
            leastBusyDeliveryPerson = deliveryPerson
          }
        }
        
        if (!leastBusyDeliveryPerson) {
          return NextResponse.json(
            { error: 'Aucun livreur ne possède le stock nécessaire pour prendre la commande' },
            { status: 400 }
          )
        }

        assignedDeliveryPerson = leastBusyDeliveryPerson
        break

      default:
        return NextResponse.json(
          { error: 'Type d\'assignation non valide' },
          { status: 400 }
        )
    }

    if (!assignedDeliveryPerson) {
      return NextResponse.json(
        { error: 'Aucun livreur trouvé' },
        { status: 404 }
      )
    }

    // Mettre à jour la commande
    const updateData = {
      assignedToId: assignedDeliveryPerson._id,
      status: OrderStatus.PICKED_UP,
      pickedUpAt: new Date(),
      updatedAt: new Date()
    }

    await mongoClient.orders.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    )

    // Ajouter l'entrée d'historique
    const historyData = {
      _id: new ObjectId(),
      orderId: new ObjectId(id),
      status: OrderStatus.PICKED_UP,
      notes: `Assigné à ${assignedDeliveryPerson.firstName} ${assignedDeliveryPerson.lastName} (${assignmentType})`,
      changedBy: new ObjectId(user.id),
      createdAt: new Date(),
      updatedAt: new Date()
    }

    await mongoClient.orderStatusHistories.insertOne(historyData)

    return NextResponse.json({
      message: 'Commande assignée avec succès',
      orderId: id,
      assignedTo: {
        _id: assignedDeliveryPerson._id.toString(),
        firstName: assignedDeliveryPerson.firstName,
        lastName: assignedDeliveryPerson.lastName,
        phone: assignedDeliveryPerson.phone
      },
      status: OrderStatus.PICKED_UP
    })
  } catch (error: any) {
    console.error('Erreur lors de l\'assignation de la commande:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de l\'assignation de la commande' },
      { status: 500 }
    )
  }
}