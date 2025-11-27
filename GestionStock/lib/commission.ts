/**
 * Calcul de la commission du livreur basée sur le total de la commande
 * 
 * Barème :
 * - < 6 500 FCFA → 500 FCFA
 * - 6 500 à < 7 000 FCFA → 1 000 FCFA
 * - 7 000 à < 8 000 FCFA → 1 500 FCFA
 * - ≥ 8 500 FCFA → 2 000 FCFA
 */

export function calculateDeliveryCommission(totalAmount: number): number {
  if (totalAmount < 6500) {
    return 500
  } else if (totalAmount >= 6500 && totalAmount < 7000) {
    return 1000
  } else if (totalAmount >= 7000 && totalAmount < 8000) {
    return 1500
  } else if (totalAmount >= 8500) {
    return 2000
  } else {
    // Cas entre 8000 et 8500 (non spécifié dans le barème, on prend 1500)
    return 1500
  }
}

/**
 * Calcule le montant à déposer en caisse
 * = Total reçu - Commission livreur
 */
export function calculateAmountToDeposit(totalAmount: number, commission: number): number {
  return Math.max(0, totalAmount - commission)
}

/**
 * Calcule les commissions pour plusieurs commandes
 * Si les commandes appartiennent au même client, une seule commission est calculée sur le total
 * Si les commandes sont pour des clients différents, chaque commande génère sa propre commission
 */
export function calculateCommissionsForOrders(
  orders: Array<{ 
    totalAmount: number
    clientId?: string | any
    _id?: string | any
  }>
): {
  totalCommission: number
  totalAmount: number
  totalToDeposit: number
  commissions: Array<{ 
    orderId?: string | any
    orderAmount: number
    commission: number
    toDeposit: number
    clientId?: string | any
  }>
} {
  // Grouper les commandes par client
  const ordersByClient = new Map<string, Array<{ totalAmount: number; _id?: string | any }>>()
  
  for (const order of orders) {
    // Utiliser clientId si disponible, sinon traiter chaque commande séparément
    const clientKey = order.clientId 
      ? (typeof order.clientId === 'string' ? order.clientId : order.clientId.toString())
      : `unique_${order._id || Math.random()}` // Si pas de clientId, chaque commande est unique
    
    if (!ordersByClient.has(clientKey)) {
      ordersByClient.set(clientKey, [])
    }
    ordersByClient.get(clientKey)!.push({
      totalAmount: order.totalAmount,
      _id: order._id
    })
  }

  const commissions: Array<{ 
    orderId?: string | any
    orderAmount: number
    commission: number
    toDeposit: number
    clientId?: string | any
  }> = []

  // Pour chaque groupe de commandes (par client)
  for (const [clientId, clientOrders] of ordersByClient.entries()) {
    if (clientOrders.length === 0) continue

    // Si plusieurs commandes pour le même client, calculer une seule commission sur le total
    if (clientOrders.length > 1 && !clientId.startsWith('unique_')) {
      const totalForClient = clientOrders.reduce((sum, o) => sum + o.totalAmount, 0)
      const commission = calculateDeliveryCommission(totalForClient)
      const toDeposit = calculateAmountToDeposit(totalForClient, commission)
      
      // Ajouter une entrée pour chaque commande du client, mais avec la commission répartie
      // Ou une seule entrée avec le total ? Je vais faire une seule entrée avec le total
      commissions.push({
        orderId: clientOrders.map(o => o._id).join(','), // IDs des commandes concernées
        orderAmount: totalForClient,
        commission,
        toDeposit,
        clientId: clientId.startsWith('unique_') ? undefined : clientId
      })
    } else {
      // Commandes de clients différents ou commande unique : commission par commande
      for (const order of clientOrders) {
        const commission = calculateDeliveryCommission(order.totalAmount)
        const toDeposit = calculateAmountToDeposit(order.totalAmount, commission)
        commissions.push({
          orderId: order._id,
          orderAmount: order.totalAmount,
          commission,
          toDeposit,
          clientId: clientId.startsWith('unique_') ? undefined : clientId
        })
      }
    }
  }

  const totalCommission = commissions.reduce((sum, c) => sum + c.commission, 0)
  const totalAmount = orders.reduce((sum, o) => sum + o.totalAmount, 0)
  const totalToDeposit = totalAmount - totalCommission

  return {
    totalCommission,
    totalAmount,
    totalToDeposit,
    commissions
  }
}

