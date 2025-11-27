import { NextRequest, NextResponse } from 'next/server'
import mongoClient from '@/lib/mongodb'
import { ObjectId } from 'mongodb'
import { OrderSource, OrderStatus } from '@/lib/models'

/**
 * API D'ENVOI DE COMMANDE DEPUIS WHATSAPP
 * 
 * Endpoint simplifié pour recevoir des commandes WhatsApp depuis un bot externe
 * 
 * URL: POST /api/whatsapp/post_whatsapp
 * 
 * Paramètres (JSON):
 * - contact_person_name: Nom du client (string, obligatoire)
 * - phone: Numéro de téléphone du client (string, obligatoire, format: +237xxxxxxxxx)
 * - address: Adresse de livraison (string, obligatoire)
 * - boutique_phone: Numéro WhatsApp de la boutique (string, obligatoire)
 * - products: Liste des produits (array, obligatoire)
 *   - name: Nom du produit (string)
 *   - quantity: Quantité (number)
 *   - price: Prix unitaire (number, optionnel)
 * - notes: Notes sur la commande (string, optionnel)
 * - whatsapp_message_id: ID du message WhatsApp (string, optionnel)
 * 
 * Authentification: Clé API WhatsApp dans le header
 * Header: X-WhatsApp-API-Key: whatsapp-bot-key-2024
 */

// Fonction pour vérifier l'authentification WhatsApp
async function verifyWhatsAppAuth(request: NextRequest): Promise<boolean> {
  const whatsappApiKey = request.headers.get('x-whatsapp-api-key')
  const expectedApiKey = process.env.WHATSAPP_API_KEY || 'whatsapp-bot-key-2024'
  
  if (whatsappApiKey === expectedApiKey) {
    return true
  }
  
  const authHeader = request.headers.get('authorization')
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7)
    if (token === 'whatsapp-bot-token-2024') {
      return true
    }
  }
  
  return false
}

export async function POST(request: NextRequest) {
  try {
    await mongoClient.connect()
    
    // Vérifier l'authentification WhatsApp
    const isWhatsAppAuth = await verifyWhatsAppAuth(request)
    if (!isWhatsAppAuth) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Authentification WhatsApp requise',
          message: 'Veuillez fournir une clé API valide dans le header X-WhatsApp-API-Key'
        },
        { status: 401 }
      )
    }
    
    const body = await request.json()
    
    const { 
      contact_person_name,
      phone,
      address,
      boutique_phone,
      products,
      notes,
      whatsapp_message_id
    } = body

    console.log('📱 [WhatsApp Bot] Nouvelle commande reçue:', { 
      contact_person_name, 
      phone, 
      boutique_phone,
      products_count: products?.length 
    })

    // ========== VALIDATION ==========
    if (!contact_person_name || !phone || !address) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Paramètres manquants',
          message: 'contact_person_name, phone et address sont obligatoires',
          missing_fields: {
            contact_person_name: !contact_person_name,
            phone: !phone,
            address: !address
          }
        },
        { status: 400 }
      )
    }

    if (!boutique_phone) {
      return NextResponse.json(
        { 
          success: false,
          error: 'boutique_phone manquant',
          message: 'Le numéro WhatsApp de la boutique est obligatoire'
        },
        { status: 400 }
      )
    }

    if (!products || !Array.isArray(products) || products.length === 0) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Produits manquants',
          message: 'La liste des produits est obligatoire et doit contenir au moins un produit'
        },
        { status: 400 }
      )
    }

    // ========== 1. TROUVER OU CRÉER LE CLIENT ==========
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '')
    
    let client = await mongoClient.clients.findOne({
      phone: { $regex: cleanPhone, $options: 'i' }
    })

    if (!client) {
      // Séparer le nom complet en prénom et nom
      const nameParts = contact_person_name.trim().split(' ')
      const firstName = nameParts[0] || 'Client'
      const lastName = nameParts.slice(1).join(' ') || 'WhatsApp'
      
      // Créer un nouveau client
      const newClientData = {
        _id: new ObjectId(),
        firstName,
        lastName,
        email: '',
        phone: cleanPhone,
        address: address,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
      
      await mongoClient.clients.insertOne(newClientData)
      client = newClientData
      console.log(`✅ [WhatsApp Bot] Nouveau client créé: ${firstName} ${lastName} (${cleanPhone})`)
    } else {
      // Mettre à jour l'adresse si elle a changé
      if (client.address !== address) {
        await mongoClient.clients.updateOne(
          { _id: client._id },
          { $set: { address, updatedAt: new Date() } }
        )
        console.log(`✅ [WhatsApp Bot] Adresse client mise à jour`)
      }
      console.log(`✅ [WhatsApp Bot] Client existant trouvé: ${client.firstName} ${client.lastName}`)
    }

    // ========== 2. TROUVER LA BOUTIQUE ==========
    const cleanBoutiquePhone = boutique_phone.replace(/[\s\-\(\)]/g, '')
    
    const boutique = await mongoClient.boutiques.findOne({
      $or: [
        { boutiquePhone: { $regex: cleanBoutiquePhone, $options: 'i' } },
        { boutiquePhone: boutique_phone }
      ]
    })

    if (!boutique) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Boutique non trouvée',
          message: `Aucune boutique trouvée avec le numéro WhatsApp: ${boutique_phone}`,
          help: 'Vérifiez que la boutique existe et que son numéro WhatsApp est correctement configuré'
        },
        { status: 404 }
      )
    }

    console.log(`✅ [WhatsApp Bot] Boutique trouvée: ${boutique.name}`)

    // ========== 3. TRAITER LES PRODUITS ==========
    const orderItems = []
    let totalAmount = 0
    const notFoundProducts = []

    for (const productRequest of products) {
      const { name, quantity, price } = productRequest

      if (!name || !quantity) {
        continue // Ignorer les produits invalides
      }

      // Rechercher le produit par nom (recherche flexible)
      const product = await mongoClient.warehouseProducts.findOne({
        name: { $regex: name, $options: 'i' },
        isActive: true
      })

      if (!product) {
        notFoundProducts.push(name)
        console.log(`⚠️ [WhatsApp Bot] Produit non trouvé: ${name}`)
        continue
      }

      // Vérifier le stock disponible
      if (product.currentStock < quantity) {
        console.log(`⚠️ [WhatsApp Bot] Stock insuffisant pour ${name}: ${product.currentStock} disponible, ${quantity} demandé`)
        return NextResponse.json(
          { 
            success: false,
            error: 'Stock insuffisant',
            message: `Stock insuffisant pour le produit "${name}". Disponible: ${product.currentStock}, Demandé: ${quantity}`,
            product: {
              name: product.name,
              available: product.currentStock,
              requested: quantity
            }
          },
          { status: 400 }
        )
      }

      // Utiliser le prix fourni ou le prix du produit en base
      const unitPrice = price || product.price
      const itemTotalPrice = unitPrice * quantity

      orderItems.push({
        warehouseProductId: product._id.toString(),
        productName: product.name,
        quantity,
        unitPrice,
        totalPrice: itemTotalPrice
      })

      totalAmount += itemTotalPrice
      console.log(`✅ [WhatsApp Bot] Produit ajouté: ${name} x ${quantity} = ${itemTotalPrice} FCFA`)
    }

    // Vérifier qu'au moins un produit a été trouvé
    if (orderItems.length === 0) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Aucun produit valide',
          message: 'Aucun des produits spécifiés n\'a été trouvé dans la base de données',
          not_found_products: notFoundProducts
        },
        { status: 400 }
      )
    }

    // ========== 4. CRÉER LA COMMANDE ==========
    const orderNumber = `WA-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`

    const orderData = {
      _id: new ObjectId(),
      orderNumber,
      clientId: client._id,
      boutiqueId: boutique._id,
      status: OrderStatus.REQUESTED,
      source: OrderSource.WHATSAPP,
      totalAmount,
      notes: notes || `Commande WhatsApp de ${contact_person_name}`,
      deliveryAddress: address,
      deliveryNotes: undefined,
      whatsappMessageId: whatsapp_message_id || undefined,
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const orderResult = await mongoClient.orders.insertOne(orderData)

    // ========== 5. CRÉER LES ARTICLES DE LA COMMANDE ==========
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
    }

    // ========== 6. CRÉER L'HISTORIQUE DE STATUT ==========
    const historyData = {
      _id: new ObjectId(),
      orderId: orderData._id,
      status: OrderStatus.REQUESTED,
      notes: 'Commande créée automatiquement via WhatsApp Bot',
      changedBy: 'whatsapp-bot',
      createdAt: new Date(),
      updatedAt: new Date()
    }

    await mongoClient.orderStatusHistories.insertOne(historyData)

    console.log(`✅ [WhatsApp Bot] Commande créée avec succès: ${orderNumber}`)

    // ========== RÉPONSE SUCCÈS ==========
    return NextResponse.json({
      success: true,
      message: 'Commande créée avec succès',
      data: {
        order_id: orderResult.insertedId.toString(),
        order_number: orderNumber,
        status: OrderStatus.REQUESTED,
        total_amount: totalAmount,
        currency: 'FCFA',
        client: {
          name: contact_person_name,
          phone: cleanPhone,
          address: address
        },
        boutique: {
          id: boutique._id.toString(),
          name: boutique.name,
          phone: boutique.boutiquePhone
        },
        items: orderItems.map(item => ({
          product_name: item.productName,
          quantity: item.quantity,
          unit_price: item.unitPrice,
          total_price: item.totalPrice
        })),
        created_at: orderData.createdAt.toISOString()
      }
    }, { status: 201 })

  } catch (error: unknown) {
    console.error('❌ [WhatsApp Bot] Erreur lors de la création de la commande:', error)
    
    return NextResponse.json(
      { 
        success: false,
        error: 'Erreur serveur',
        message: 'Une erreur s\'est produite lors de la création de la commande',
        details: error instanceof Error ? error.message : 'Erreur inconnue'
      },
      { status: 500 }
    )
  }
}

// GET: Récupérer les informations sur l'endpoint (documentation)
export async function GET() {
  return NextResponse.json({
    endpoint: '/api/whatsapp/post_whatsapp',
    method: 'POST',
    description: 'Créer une commande depuis WhatsApp',
    authentication: {
      type: 'API Key',
      header: 'X-WhatsApp-API-Key',
      value: 'whatsapp-bot-key-2024'
    },
    parameters: {
      contact_person_name: {
        type: 'string',
        required: true,
        description: 'Nom complet du client',
        example: 'Jean Dupont'
      },
      phone: {
        type: 'string',
        required: true,
        description: 'Numéro de téléphone du client',
        example: '+237690123456'
      },
      address: {
        type: 'string',
        required: true,
        description: 'Adresse de livraison',
        example: 'Station Bessieux, Douala'
      },
      boutique_phone: {
        type: 'string',
        required: true,
        description: 'Numéro WhatsApp de la boutique',
        example: '+237691234567'
      },
      products: {
        type: 'array',
        required: true,
        description: 'Liste des produits commandés',
        example: [
          {
            name: 'Coca Cola',
            quantity: 10,
            price: 500
          }
        ]
      },
      notes: {
        type: 'string',
        required: false,
        description: 'Notes supplémentaires sur la commande',
        example: 'Livraison urgente'
      },
      whatsapp_message_id: {
        type: 'string',
        required: false,
        description: 'ID du message WhatsApp source',
        example: 'wamid_xxxxx'
      }
    },
    example_request: {
      url: 'http://localhost:3000/api/whatsapp/post_whatsapp',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-WhatsApp-API-Key': 'whatsapp-bot-key-2024'
      },
      body: {
        contact_person_name: 'Jean Dupont',
        phone: '+237690123456',
        address: 'Station Bessieux, Douala',
        boutique_phone: '+237691234567',
        products: [
          {
            name: 'Coca Cola',
            quantity: 10,
            price: 500
          },
          {
            name: 'Fanta',
            quantity: 5,
            price: 500
          }
        ],
        notes: 'Livraison urgente'
      }
    }
  })
}

