// Utilitaires pour la gestion des prix automatiques
export class PriceParser {
  
  /**
   * Parse un prix depuis une chaîne de caractères
   * Exemples: "10000f", "10 000 FCFA", "10000", "10k", "10.5k"
   */
  static parsePrice(priceString: string): number | null {
    if (!priceString || typeof priceString !== 'string') {
      return null
    }

    // Nettoyer la chaîne
    let cleanPrice = priceString.trim()
    
    // Supprimer les espaces
    cleanPrice = cleanPrice.replace(/\s/g, '')
    
    // Supprimer les suffixes de devise
    cleanPrice = cleanPrice.replace(/[fFcCfFaA]+$/, '')
    cleanPrice = cleanPrice.replace(/FCFA$/i, '')
    cleanPrice = cleanPrice.replace(/CFA$/i, '')
    
    // Gérer les suffixes k/K pour milliers
    if (cleanPrice.toLowerCase().endsWith('k')) {
      cleanPrice = cleanPrice.slice(0, -1)
      const numValue = parseFloat(cleanPrice)
      if (!isNaN(numValue)) {
        return Math.round(numValue * 1000)
      }
    }
    
    // Gérer les suffixes m/M pour millions
    if (cleanPrice.toLowerCase().endsWith('m')) {
      cleanPrice = cleanPrice.slice(0, -1)
      const numValue = parseFloat(cleanPrice)
      if (!isNaN(numValue)) {
        return Math.round(numValue * 1000000)
      }
    }
    
    // Parser comme nombre normal
    const numValue = parseFloat(cleanPrice)
    if (!isNaN(numValue)) {
      return Math.round(numValue)
    }
    
    return null
  }

  /**
   * Formate un prix pour l'affichage
   */
  static formatPrice(price: number): string {
    return new Intl.NumberFormat('fr-FR').format(price) + ' FCFA'
  }

  /**
   * Valide qu'un prix est dans une plage raisonnable
   */
  static validatePrice(price: number, minPrice: number = 100, maxPrice: number = 10000000): boolean {
    return price >= minPrice && price <= maxPrice
  }

  /**
   * Parse un produit depuis une chaîne WhatsApp
   * Exemples: "Coca 2 10000f", "Pizza 1 15000", "Pain 3"
   */
  static parseProductFromWhatsApp(productString: string): {
    name: string;
    quantity: number;
    price?: number;
  } | null {
    if (!productString || typeof productString !== 'string') {
      return null
    }

    const parts = productString.trim().split(/\s+/)
    
    if (parts.length < 2) {
      return null
    }

    const name = parts[0]
    let quantity = 1
    let price: number | undefined

    // Essayer de parser la quantité (deuxième partie)
    const quantityPart = parts[1]
    const parsedQuantity = parseInt(quantityPart)
    if (!isNaN(parsedQuantity) && parsedQuantity > 0) {
      quantity = parsedQuantity
    }

    // Essayer de parser le prix (troisième partie si elle existe)
    if (parts.length >= 3) {
      const pricePart = parts.slice(2).join(' ')
      const parsedPrice = this.parsePrice(pricePart)
      if (parsedPrice !== null && this.validatePrice(parsedPrice)) {
        price = parsedPrice
      }
    }

    return {
      name,
      quantity,
      price
    }
  }

  /**
   * Parse une liste de produits depuis un message WhatsApp
   * Exemples: "Coca 2 10000f\nPizza 1 15000\nPain 3"
   */
  static parseProductsFromWhatsApp(message: string): Array<{
    name: string;
    quantity: number;
    price?: number;
  }> {
    if (!message || typeof message !== 'string') {
      return []
    }

    const lines = message.split(/[\n\r]+/).map(line => line.trim()).filter(line => line.length > 0)
    const products = []

    for (const line of lines) {
      const product = this.parseProductFromWhatsApp(line)
      if (product) {
        products.push(product)
      }
    }

    return products
  }
}

// Exemples d'utilisation:
/*
const price1 = PriceParser.parsePrice("10000f") // 10000
const price2 = PriceParser.parsePrice("10k") // 10000
const price3 = PriceParser.parsePrice("1.5m") // 1500000

const product1 = PriceParser.parseProductFromWhatsApp("Coca 2 10000f")
// { name: "Coca", quantity: 2, price: 10000 }

const products = PriceParser.parseProductsFromWhatsApp(`
Coca 2 10000f
Pizza 1 15000
Pain 3
`)
// [
//   { name: "Coca", quantity: 2, price: 10000 },
//   { name: "Pizza", quantity: 1, price: 15000 },
//   { name: "Pain", quantity: 3 }
// ]
*/
