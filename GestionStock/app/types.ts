export interface StockSummary {
  inStockCount: number
  lowStockCount: number
  outOfStockCount: number
  criticalProducts: {
    _id: string
    name: string
    quantity: number
    unit: string
    imageUrl: string
  }[]
}

export interface Product {
  _id: string
  name: string
  description: string
  category: {
    _id: string
    name: string
  }
  categoryName?: string
  quantity?: number
  currentStock: number
  minStock: number
  maxStock: number
  unit: string
  imageUrl: string
  createdAt: string
}

export interface User {
  _id: string
  firstName: string
  lastName: string
  email: string
  role: string
  boutiqueId?: string
  boutique?: {
    _id: string
    name: string
    address: string
  }
}

export interface Boutique {
  _id: string
  name: string
  address: string
  isActive: boolean
  createdAt: string
}

export interface Category {
  _id: string
  name: string
  description?: string
  createdAt: string
}

export interface Assignment {
  _id: string
  quantity: number
  status: string
  notes: string
  createdAt: string
  warehouseProduct: {
    _id: string
    name: string
    unit: string
    imageUrl: string
    category: {
      name: string
    }
  }
  boutique: {
    _id: string
    name: string
    address: string
  }
  assignedBy: {
    firstName: string
    lastName: string
    email: string
  }
}

export interface DeliveryPerson {
  _id: string
  firstName: string
  lastName: string
  email: string
  boutique: {
    _id: string
    name: string
  }
}

export interface Order {
  _id: string
  orderNumber: string
  status: string
  totalAmount: number
  createdAt: string
  notes?: string
  cancellationReason?: string
  source?: 'WHATSAPP' | 'NORMAL' // Ajout de la propriété source
  latitude?: number // Coordonnées GPS de la commande
  longitude?: number
  zone?: {
    _id: string
    name: string
    color: string
  } // Zone de livraison de la commande
  canTake?: boolean // Indique si le livreur peut prendre cette commande (dans sa zone)
  client: {
    _id: string
    firstName: string
    lastName: string
    email: string
    phone: string
    address: string
    latitude?: number
    longitude?: number
  }
  boutique: {
    _id: string
    name: string
  }
  assignedTo?: {
    _id: string
    firstName: string
    lastName: string
  }
  items: {
    _id: string
    quantity: number
    unitPrice: number
    totalPrice: number
    warehouseProduct: {
      _id: string
      name: string
      imageUrl: string
      category: {
        name: string
      }
    }
  }[]
}

export interface Transaction {
  _id: string
  productName: string
  categoryName: string
  quantity: number
  unit: string
  type: 'IN' | 'OUT'
  imageUrl?: string
  createdAt: string
}

export interface ProductOverviewStats {
  totalProducts: number
  totalCategories: number
  stockValue: number
  totalTransactions: number
}

export interface ChartData {
  name: string
  value: number
}
