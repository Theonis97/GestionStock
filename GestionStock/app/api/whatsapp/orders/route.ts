import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { ObjectId } from 'mongodb'
import { OrderSource, OrderStatus } from '@/lib/models'
import { PriceParser } from '@/lib/priceParser'

// Fonction pour vérifier l'authentification WhatsApp (clé API ou token spécial)
async function verifyWhatsAppAuth(request: NextRequest): Promise<boolean> {
  // Vérifier la clé API WhatsApp dans les headers
  const whatsappApiKey = request.headers.get('x-whatsapp-api-key')
  const expectedApiKey = process.env.WHATSAPP_API_KEY || 'whatsapp-bot-key-2024'
  
  if (whatsappApiKey === expectedApiKey) {
    return true
  }
  
  // Vérifier aussi l'autorisation Bearer pour compatibilité
  const authHeader = request.headers.get('authorization')
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7)
    // Pour les bots WhatsApp, accepter un token spécial
    if (token === 'whatsapp-bot-token-2024') {
      return true
    }
  }
  
  return false
}

// POST /api/whatsapp/orders - Créer une commande depuis WhatsApp (PUBLIC pour bots)
export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    
    // Vérifier l'authentification WhatsApp
    const isWhatsAppAuth = await verifyWhatsAppAuth(request)
    if (!isWhatsAppAuth) {
      return NextResponse.json(
        { error: 'Authentification WhatsApp requise' },
        { status: 401 }
      )
    }
    
    const body = await request.json()
    
    const { 
      clientPhone,
      boutiquePhone,
      products, // Array de { name, quantity, price }
      notes,
      whatsappMessageId,
      deliveryAddress
    } = body

    console.log('📱 Création commande WhatsApp:', { clientPhone, boutiquePhone, products })

    // Validation
    if (!clientPhone || !boutiquePhone || !products || products.length === 0) {
      return NextResponse.json(
        { error: 'Téléphone client, téléphone boutique et produits sont obligatoires' },
        { status: 400 }
      )
    }

    // 1. Trouver ou créer le client
    const cleanClientPhone = clientPhone.replace(/[\s\-\(\)]/g, '')
    
    let client = await mongoClient.clients.findOne({
      phone: { $regex: cleanClientPhone, $options: 'i' }
    })

    if (!client) {
      // Créer un nouveau client
      const newClientData = {
        _id: new ObjectId(),
        firstName: 'Client',
        lastName: 'WhatsApp',
        email: '',
        phone: cleanClientPhone,
        address: deliveryAddress || '',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
      
      await mongoClient.clients.insertOne(newClientData)
      client = newClientData
      console.log(`✅ Nouveau client créé: ${client.phone}`)
    } else {
      console.log(`✅ Client existant trouvé: ${client.firstName} ${client.lastName}`)
    }

    // 2. Trouver la boutique par numéro WhatsApp
    const boutique = await mongoClient.boutiques.findOne({
      boutiquePhone: boutiquePhone
    })

    if (!boutique) {
      return NextResponse.json(
        { error: 'Boutique non trouvée avec ce numéro WhatsApp' },
        { status: 404 }
      )
    }

    // 3. Rechercher et valider les produits
    const orderItems = []
    let totalAmount = 0

    for (const productRequest of products) {
      let { name, quantity, price } = productRequest

      // Si price est une chaîne, essayer de la parser
      if (typeof price === 'string') {
        const parsedPrice = PriceParser.parsePrice(price)
        if (parsedPrice !== null) {
          price = parsedPrice
        }
      }

      // Rechercher le produit par nom
      const product = await mongoClient.warehouseProducts.findOne({
        name: { $regex: name, $options: 'i' },
        currentStock: { $gte: quantity }
      })

      if (!product) {
        return NextResponse.json(
          { error: `Produit "${name}" non trouvé ou stock insuffisant` },
          { status: 404 }
        )
      }

      // Utiliser le prix fourni ou le prix du produit
      const unitPrice = price || product.price
      const itemTotalPrice = unitPrice * quantity

      orderItems.push({
        warehouseProductId: product._id.toString(),
        quantity,
        unitPrice,
        totalPrice: itemTotalPrice
      })

      totalAmount += itemTotalPrice
    }

    // 4. Générer un numéro de commande unique
    const orderNumber = `WA-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`

    // 5. Créer la commande
    const orderData = {
      _id: new ObjectId(),
      orderNumber,
      clientId: new ObjectId(client._id),
      boutiqueId: boutique._id,
      status: OrderStatus.REQUESTED,
      source: OrderSource.WHATSAPP,
      totalAmount,
      notes: notes || 'Commande créée via WhatsApp',
      deliveryAddress: deliveryAddress || client.address,
      whatsappMessageId: whatsappMessageId || null,
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const orderResult = await mongoClient.orders.insertOne(orderData)

    // 6. Créer les articles de la commande
    for (const item of orderItems) {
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

      // Décrémenter le stock
      await mongoClient.warehouseProducts.updateOne(
        { _id: new ObjectId(item.warehouseProductId) },
        { $inc: { currentStock: -item.quantity } }
      )
    }

    // 7. Créer l'historique de statut
    const historyData = {
      _id: new ObjectId(),
      orderId: orderData._id,
      status: OrderStatus.REQUESTED,
      notes: 'Commande créée via WhatsApp',
      changedBy: 'whatsapp-bot',
      createdAt: new Date(),
      updatedAt: new Date()
    }

    await mongoClient.orderStatusHistories.insertOne(historyData)

    console.log('✅ Commande WhatsApp créée:', orderNumber)

    return NextResponse.json({
      _id: orderResult.insertedId.toString(),
      orderNumber: orderData.orderNumber,
      status: orderData.status,
      totalAmount: orderData.totalAmount,
      client: {
        _id: client._id,
        firstName: client.firstName,
        lastName: client.lastName,
        phone: client.phone
      },
      boutique: {
        _id: boutique._id.toString(),
        name: boutique.name,
        boutiquePhone: boutique.boutiquePhone
      },
      items: orderItems,
      createdAt: orderData.createdAt
    }, { status: 201 })

  } catch (error: unknown) {
    console.error('Erreur lors de la création de la commande WhatsApp:', error)
    
    return NextResponse.json(
      { error: 'Erreur lors de la création de la commande WhatsApp' },
      { status: 500 }
    )
  }
}
