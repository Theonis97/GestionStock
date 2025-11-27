import { NextRequest, NextResponse } from 'next/server';
import mongoClient from '@/lib/mongodb'
import { requireAuth } from '@/lib/auth';
import { ObjectId } from 'mongodb';
import { OrderStatus, OrderSource } from '@/lib/models';
import { buildOrganizationFilter, attachOrganization } from '@/lib/tenant';

export async function GET(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const boutiqueId = searchParams.get('boutiqueId')
    const clientId = searchParams.get('clientId')
    const assignedToId = searchParams.get('assignedToId')
    const source = searchParams.get('source')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const skip = (page - 1) * limit

    // Construire les conditions de filtrage
    const filter: any = buildOrganizationFilter(user)
    const hasGlobalAccess = user.role === 'ADMIN' || user.role === 'GESTIONNAIRE_STOCK'

    if (!hasGlobalAccess) {
      if (!user.boutiqueId) {
        return NextResponse.json({ error: 'Aucune boutique associée' }, { status: 400 })
      }
      filter.boutiqueId = new ObjectId(user.boutiqueId)
    }

    if (user.role === 'LIVREUR' && !assignedToId) {
      // Les livreurs voient toutes les commandes de leur boutique (assignées ou non)
      // On ne filtre pas par assignedToId ici, sauf si spécifié explicitement
    }

    // Appliquer les filtres supplémentaires pour les admins/gestionnaires de stock
    if (status) {
      filter.status = status
    }

    if (boutiqueId && hasGlobalAccess) {
      filter.boutiqueId = new ObjectId(boutiqueId)
    }

    if (clientId) {
      filter.clientId = new ObjectId(clientId)
    }

    if (assignedToId) {
      // Pour les livreurs, montrer les commandes assignées à eux OU les commandes disponibles (non assignées)
      if (assignedToId === 'available') {
        filter.assignedToId = null
        filter.status = OrderStatus.READY
      } else {
        filter.assignedToId = new ObjectId(assignedToId)
      }
    }

    if (source) {
      filter.source = source
    }

    // Recherche textuelle (simplifiée pour MongoDB)
    if (search) {
      // Pour MongoDB, on utilisera une recherche regex
      filter.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
        { 'client.firstName': { $regex: search, $options: 'i' } },
        { 'client.lastName': { $regex: search, $options: 'i' } },
        { 'client.phone': { $regex: search, $options: 'i' } }
      ]
    }

    const [orders, total] = await Promise.all([
      mongoClient.orders.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
      mongoClient.orders.countDocuments(filter)
    ])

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

    // Récupérer les zones du livreur si c'est un livreur
    let deliveryPersonZones: any[] = []
    let canTakeOrders: boolean = false
    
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
        canTakeOrders = true
      }
    }

    // Enrichir les données avec les informations des clients, boutiques, livreurs et produits
    const enrichedOrders = await Promise.all(
      orders.map(async (order) => {
        const clientFilter = buildOrganizationFilter(user, { _id: order.clientId })
        const boutiqueFilter = order.boutiqueId ? buildOrganizationFilter(user, { _id: order.boutiqueId }) : null
        const assignedToFilter = order.assignedToId ? buildOrganizationFilter(user, { _id: order.assignedToId }) : null
        
        const [client, boutique, assignedTo, items] = await Promise.all([
          mongoClient.clients.findOne(clientFilter),
          boutiqueFilter ? mongoClient.boutiques.findOne(boutiqueFilter) : null,
          assignedToFilter ? mongoClient.users.findOne(assignedToFilter) : null,
          mongoClient.orderItems.find(buildOrganizationFilter(user, { orderId: order._id })).toArray()
        ])

        // Calculer si le livreur peut prendre cette commande (si c'est un livreur)
        let canTake = false
        if (canTakeOrders && !order.assignedToId && deliveryPersonZones.length > 0) {
          // Récupérer les coordonnées de la commande
          let orderLat = order.latitude
          let orderLon = order.longitude
          
          // Si pas de coordonnées dans l'ordre, récupérer depuis le client
          if ((!orderLat || !orderLon) && client) {
            orderLat = client.latitude
            orderLon = client.longitude
          }
          
          // Vérifier si la commande est dans une des zones du livreur
          if (orderLat && orderLon) {
            for (const zone of deliveryPersonZones) {
              // Vérifier que la zone appartient à la boutique de la commande
              if (order.boutiqueId && zone.boutiqueId.toString() === order.boutiqueId.toString()) {
                const distance = calculateDistance(
                  orderLat,
                  orderLon,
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
        }

        // Enrichir les items avec les informations des produits
        const enrichedItems = await Promise.all(
          items.map(async (item) => {
            const [warehouseProduct, category] = await Promise.all([
              mongoClient.warehouseProducts.findOne({ _id: item.warehouseProductId }),
              item.warehouseProductId ? mongoClient.categories.findOne({ _id: item.warehouseProductId }) : null
            ])

            return {
              _id: item._id.toString(),
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: item.totalPrice,
              createdAt: item.createdAt,
              updatedAt: item.updatedAt,
              warehouseProduct: warehouseProduct ? {
                _id: warehouseProduct._id.toString(),
                name: warehouseProduct.name,
                unit: warehouseProduct.unit,
                imageUrl: warehouseProduct.imageUrl,
                category: category ? {
                  name: category.name
                } : null
              } : null
            }
          })
        )

        // Récupérer la zone de la commande si elle a des coordonnées
        let orderZone = null
        if ((order.latitude && order.longitude) || (client && client.latitude && client.longitude)) {
          const finalLat = order.latitude || client?.latitude
          const finalLon = order.longitude || client?.longitude
          
          if (finalLat && finalLon && order.boutiqueId) {
            const zonesFilter = buildOrganizationFilter(user, {
              boutiqueId: order.boutiqueId,
              isActive: true
            })
            const allZones = await mongoClient.deliveryZones.find(zonesFilter).toArray()
            
            for (const zone of allZones) {
              const distance = calculateDistance(
                finalLat,
                finalLon,
                zone.center.latitude,
                zone.center.longitude
              )
              
              if (distance <= (zone.radius || 5)) {
                orderZone = {
                  _id: zone._id.toString(),
                  name: zone.name,
                  color: zone.color
                }
                break
              }
            }
          }
        }

        return {
          _id: order._id.toString(),
          orderNumber: order.orderNumber,
          status: order.status,
          source: order.source,
          totalAmount: order.totalAmount,
          notes: order.notes,
          deliveryAddress: order.deliveryAddress,
          deliveryNotes: order.deliveryNotes,
          latitude: order.latitude || client?.latitude,
          longitude: order.longitude || client?.longitude,
          createdAt: order.createdAt,
          updatedAt: order.updatedAt,
          confirmedAt: order.confirmedAt,
          preparingAt: order.preparingAt,
          readyAt: order.readyAt,
          pickedUpAt: order.pickedUpAt,
          deliveredAt: order.deliveredAt,
          paidAt: order.paidAt,
          closedAt: order.closedAt,
          cancelledAt: order.cancelledAt,
          cancellationReason: order.cancellationReason,
          client: client ? {
            _id: client._id.toString(),
            firstName: client.firstName,
            lastName: client.lastName,
            email: client.email,
            phone: client.phone,
            address: client.address,
            latitude: client.latitude,
            longitude: client.longitude
          } : null,
          boutique: boutique ? {
            _id: boutique._id.toString(),
            name: boutique.name,
            address: boutique.address
          } : null,
          assignedTo: assignedTo ? {
            _id: assignedTo._id.toString(),
            firstName: assignedTo.firstName,
            lastName: assignedTo.lastName,
            phone: assignedTo.phone
          } : null,
          zone: orderZone,
          canTake: user.role === 'LIVREUR' ? canTake : undefined, // Seulement pour les livreurs
          items: enrichedItems
        }
      })
    )

    return NextResponse.json({
      orders: enrichedOrders,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error: any) {
    console.error('Erreur lors de la récupération des commandes:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des commandes' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    const user = await requireAuth(request)
    const body = await request.json()
    const { 
      clientId, 
      boutiqueId, 
      items, 
      notes, 
      deliveryAddress, 
      deliveryNotes,
      source = OrderSource.MANUAL,
      whatsappMessageId 
    } = body

    if (!clientId || !boutiqueId || !items || items.length === 0) {
      return NextResponse.json(
        { error: 'Client, boutique et articles sont obligatoires' },
        { status: 400 }
      )
    }

    // Vérifier les permissions
    if (user.role === 'GESTIONNAIRE_BOUTIQUE' && user.boutiqueId !== boutiqueId) {
      return NextResponse.json(
        { error: 'Accès non autorisé à cette boutique' },
        { status: 403 }
      )
    }

    // Générer un numéro de commande unique
    const orderNumber = `CMD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`

    // Calculer le montant total
    const totalAmount = items.reduce((sum: number, item: any) => sum + item.totalPrice, 0)

    // Créer la commande
    const orderData = attachOrganization(user, {
      _id: new ObjectId(),
      orderNumber,
      clientId: new ObjectId(clientId),
      boutiqueId: boutiqueId ? new ObjectId(boutiqueId) : null,
      status: OrderStatus.REQUESTED,
      source: source,
      totalAmount,
      notes: notes || '',
      deliveryAddress: deliveryAddress || null,
      deliveryNotes: deliveryNotes || null,
      whatsappMessageId: whatsappMessageId || null,
      createdAt: new Date(),
      updatedAt: new Date()
    })

    const orderResult = await mongoClient.orders.insertOne(orderData)

    // Créer les articles de la commande
    for (const item of items) {
      const itemData = {
        _id: new ObjectId(),
        orderId: orderData._id,
        warehouseProductId: new ObjectId(item.warehouseProductId),
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice,
        createdAt: new Date(),
        updatedAt: new Date()
      }

      await mongoClient.orderItems.insertOne(itemData)
    }

    // Ajouter l'entrée d'historique initiale
    const historyData = {
      _id: new ObjectId(),
      orderId: orderData._id,
      status: OrderStatus.REQUESTED,
      notes: 'Commande créée',
      changedBy: new ObjectId(user.id),
      createdAt: new Date(),
      updatedAt: new Date()
    }

    await mongoClient.orderStatusHistories.insertOne(historyData)

    return NextResponse.json({
      _id: orderResult.insertedId.toString(),
      orderNumber: orderData.orderNumber,
      status: orderData.status,
      totalAmount: orderData.totalAmount,
      createdAt: orderData.createdAt
    }, { status: 201 })
  } catch (error: any) {
    console.error('Erreur lors de la création de la commande:', error)
    
    if (error.message === 'Non autorisé') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Erreur lors de la création de la commande' },
      { status: 500 }
    )
  }
}