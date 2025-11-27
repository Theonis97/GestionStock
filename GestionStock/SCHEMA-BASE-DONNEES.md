# 🗄️ Schéma de Base de Données - Intech Stock

## 📊 Vue d'Ensemble

Base de données MongoDB avec **25 collections** organisées en modules fonctionnels.

---

## 🔗 Diagramme ER (Entité-Relation)

```mermaid
erDiagram
    User ||--o{ Boutique : "gère"
    User ||--o{ Order : "crée/gère"
    User ||--o{ Payment : "enregistre"
    User ||--o{ CashierSession : "ouvre"
    User ||--o{ DeliveryValidation : "valide"
    User ||--o{ DailyClosures : "clôture"
    User ||--o{ DeliveryZone : "assigne"
    
    Boutique ||--o{ Category : "contient"
    Boutique ||--o{ StockItem : "possède"
    Boutique ||--o{ Order : "reçoit"
    Boutique ||--o{ DeliveryZone : "définit"
    Boutique ||--o{ Payment : "reçoit"
    Boutique ||--o{ CashierSession : "associe"
    
    Category ||--o{ WarehouseProduct : "classe"
    Category ||--o{ StockItem : "classe"
    
    WarehouseProduct ||--o{ StockItem : "stocké_dans"
    WarehouseProduct ||--o{ StockAssignment : "assigné_via"
    WarehouseProduct ||--o{ OrderItem : "commandé_dans"
    WarehouseProduct ||--o{ DeliveryItem : "livré_dans"
    WarehouseProduct ||--o{ DeliveryPersonStock : "stock_livreur"
    WarehouseProduct ||--o{ ReplenishmentRequest : "demandé_via"
    WarehouseProduct ||--o{ ProductReturn : "retourné_via"
    
    Client ||--o{ Order : "passe"
    Client ||--o{ WhatsAppMessage : "envoie"
    
    Order ||--o{ OrderItem : "contient"
    Order ||--o{ OrderStatusHistory : "historise"
    Order ||--o{ Payment : "payé_via"
    Order ||--o{ DeliveryValidation : "validé_via"
    Order ||--o{ WhatsAppMessage : "créé_via"
    
    Delivery ||--o{ DeliveryItem : "contient"
    
    Payment ||--o{ Commission : "génère"
    
    WhatsAppMessage ||--o{ WhatsAppResponse : "répond_via"
    WhatsAppClient ||--o{ WhatsAppMessage : "envoie"
    WhatsAppGroup ||--o{ WhatsAppMessage : "reçoit"
    
    DeliveryZone ||--o{ Order : "livre_dans"
    
    User {
        ObjectId _id PK
        string email UK
        string password
        string firstName
        string lastName
        string phone
        UserRole role
        boolean isActive
        ObjectId boutiqueId FK
        ObjectId[] deliveryZoneIds FK
        number currentBalance
        string licenseNumber
        string vehiclePlate
        string vehicleType
        Date createdAt
        Date updatedAt
    }
    
    Boutique {
        ObjectId _id PK
        string name
        string email UK
        string address
        string phone
        string boutiquePhone UK
        string description
        boolean isActive
        Date createdAt
        Date updatedAt
    }
    
    Category {
        ObjectId _id PK
        string name
        string description
        ObjectId boutiqueId FK
        Date createdAt
        Date updatedAt
    }
    
    WarehouseProduct {
        ObjectId _id PK
        string name
        string description
        string unit
        string imageUrl
        number price
        number currentStock
        number minStock
        number maxStock
        number numberOfCartons
        number piecesPerCarton
        ObjectId categoryId FK
        Date createdAt
        Date updatedAt
    }
    
    StockItem {
        ObjectId _id PK
        number quantity
        number reservedQuantity
        ObjectId warehouseProductId FK
        ObjectId boutiqueId FK
        Date createdAt
        Date updatedAt
    }
    
    StockAssignment {
        ObjectId _id PK
        number quantity
        AssignmentStatus status
        string notes
        ObjectId warehouseProductId FK
        ObjectId boutiqueId FK
        ObjectId assignedById FK
        Date createdAt
        Date updatedAt
    }
    
    Client {
        ObjectId _id PK
        string firstName
        string lastName
        string email
        string phone UK
        string address
        number latitude
        number longitude
        boolean isActive
        Date createdAt
        Date updatedAt
    }
    
    Order {
        ObjectId _id PK
        string orderNumber UK
        OrderStatus status
        number totalAmount
        string notes
        string deliveryAddress
        string deliveryNotes
        number latitude
        number longitude
        Date requestedAt
        Date confirmedAt
        Date preparingAt
        Date readyAt
        Date pickedUpAt
        Date deliveredAt
        Date paidAt
        string paymentMethod
        Date closedAt
        Date cancelledAt
        string cancellationReason
        Date validatedAt
        ObjectId validatedBy FK
        OrderSource source
        ObjectId whatsappMessageId FK
        ObjectId clientId FK
        ObjectId boutiqueId FK
        ObjectId assignedToId FK
        Date createdAt
        Date updatedAt
    }
    
    OrderItem {
        ObjectId _id PK
        number quantity
        number unitPrice
        number totalPrice
        ObjectId orderId FK
        ObjectId warehouseProductId FK
        Date createdAt
        Date updatedAt
    }
    
    Payment {
        ObjectId _id PK
        number amount
        PaymentMethod paymentMethod
        PaymentStatus status
        string reference
        string notes
        ObjectId orderId FK
        ObjectId cashierId FK
        ObjectId boutiqueId FK
        ObjectId deliveryPersonId FK
        number commissionAmount
        ObjectId cashierSessionId FK
        Date createdAt
        Date updatedAt
    }
    
    Commission {
        ObjectId _id PK
        ObjectId paymentId FK
        ObjectId deliveryPersonId FK
        number amount
        number percentage
        CommissionStatus status
        Date paidAt
        string notes
        Date createdAt
        Date updatedAt
    }
    
    CashierSession {
        ObjectId _id PK
        ObjectId cashierId FK
        ObjectId boutiqueId FK
        Date openedAt
        Date closedAt
        number openingBalance
        number closingBalance
        number expectedBalance
        number difference
        number totalSales
        number totalTransactions
        number totalCash
        number totalCard
        number totalMobile
        string status
        string notes
        Date createdAt
        Date updatedAt
    }
    
    DeliveryZone {
        ObjectId _id PK
        string name
        string description
        string color
        ObjectId boutiqueId FK
        object boundaries
        object center
        number radius
        boolean isActive
        number deliveryFee
        number estimatedDeliveryTime
        Date createdAt
        Date updatedAt
    }
    
    WhatsAppMessage {
        ObjectId _id PK
        string messageId UK
        string fromNumber
        string fromName
        string groupId
        string groupName
        string messageText
        WhatsAppMessageType messageType
        boolean isOrder
        boolean processed
        Date processedAt
        ObjectId orderId FK
        ObjectId clientId FK
        Date createdAt
        Date updatedAt
    }
```

---

## 📋 Collections Détaillées

### 👥 **Module Utilisateurs & Authentification**

#### `users`
```typescript
{
  _id: ObjectId,
  email: string (unique, required),
  password: string (hashed, required),
  firstName: string (required),
  lastName: string (required),
  phone?: string,
  role: UserRole (required),
  isActive: boolean (default: true),
  boutiqueId?: ObjectId (FK → boutiques),
  deliveryZoneIds?: ObjectId[] (FK → deliveryZones),
  currentBalance?: number,
  licenseNumber?: string,
  vehiclePlate?: string,
  vehicleType?: string,
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `email` (unique)
- `boutiqueId`
- `role`
- `isActive`

---

### 🏪 **Module Boutiques**

#### `boutiques`
```typescript
{
  _id: ObjectId,
  name: string (required),
  email: string (unique, required),
  address?: string,
  phone?: string,
  boutiquePhone?: string (unique, WhatsApp),
  description?: string,
  isActive: boolean (default: true),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `email` (unique)
- `boutiquePhone` (unique)
- `isActive`

---

### 📦 **Module Stock & Produits**

#### `categories`
```typescript
{
  _id: ObjectId,
  name: string (required),
  description?: string,
  boutiqueId?: ObjectId (FK → boutiques),
  createdAt: Date,
  updatedAt: Date
}
```

#### `warehouseProducts`
```typescript
{
  _id: ObjectId,
  name: string (required),
  description: string (required),
  unit: string (required),
  imageUrl: string (required),
  price: number (required),
  currentStock: number (default: 0),
  minStock: number (default: 0),
  maxStock: number (default: 0),
  numberOfCartons: number (default: 0),
  piecesPerCarton: number (default: 0),
  categoryId: ObjectId (FK → categories, required),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `categoryId`
- `name` (text search)
- `currentStock`

#### `stockItems`
```typescript
{
  _id: ObjectId,
  quantity: number (required),
  reservedQuantity: number (default: 0),
  warehouseProductId: ObjectId (FK → warehouseProducts, required),
  boutiqueId: ObjectId (FK → boutiques, required),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `warehouseProductId`
- `boutiqueId`
- Compound: `{warehouseProductId: 1, boutiqueId: 1}` (unique)

#### `stockAssignments`
```typescript
{
  _id: ObjectId,
  quantity: number (required),
  status: AssignmentStatus (required),
  notes?: string,
  warehouseProductId: ObjectId (FK → warehouseProducts, required),
  boutiqueId: ObjectId (FK → boutiques, required),
  assignedById: ObjectId (FK → users, required),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `status`
- `boutiqueId`
- `assignedById`

---

### 🛒 **Module Commandes**

#### `clients`
```typescript
{
  _id: ObjectId,
  firstName: string (required),
  lastName: string (required),
  email?: string,
  phone: string (unique, required),
  address?: string,
  latitude?: number,
  longitude?: number,
  isActive: boolean (default: true),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `phone` (unique)
- `isActive`
- `{latitude: 1, longitude: 1}` (geospatial)

#### `orders`
```typescript
{
  _id: ObjectId,
  orderNumber: string (unique, required),
  status: OrderStatus (required),
  totalAmount: number (required),
  notes?: string,
  deliveryAddress?: string,
  deliveryNotes?: string,
  latitude?: number,
  longitude?: number,
  requestedAt?: Date,
  confirmedAt?: Date,
  preparingAt?: Date,
  readyAt?: Date,
  pickedUpAt?: Date,
  deliveredAt?: Date,
  paidAt?: Date,
  paymentMethod?: string,
  closedAt?: Date,
  cancelledAt?: Date,
  cancellationReason?: string,
  validatedAt?: Date,
  validatedBy?: ObjectId (FK → users),
  source: OrderSource (required),
  whatsappMessageId?: ObjectId (FK → whatsappMessages),
  clientId: ObjectId (FK → clients, required),
  boutiqueId: ObjectId (FK → boutiques, required),
  assignedToId?: ObjectId (FK → users),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `orderNumber` (unique)
- `status`
- `clientId`
- `boutiqueId`
- `assignedToId`
- `source`
- `{latitude: 1, longitude: 1}` (geospatial)
- `createdAt` (descending)

#### `orderItems`
```typescript
{
  _id: ObjectId,
  quantity: number (required),
  unitPrice: number (required),
  totalPrice: number (required),
  orderId: ObjectId (FK → orders, required),
  warehouseProductId: ObjectId (FK → warehouseProducts, required),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `orderId`
- `warehouseProductId`

#### `orderStatusHistories`
```typescript
{
  _id: ObjectId,
  status: OrderStatus (required),
  notes?: string,
  changedBy?: string,
  orderId: ObjectId (FK → orders, required),
  createdAt: Date
}
```

**Indexes:**
- `orderId`
- `createdAt`

---

### 🚚 **Module Livraisons**

#### `deliveries`
```typescript
{
  _id: ObjectId,
  status: DeliveryStatus (required),
  deliveryDate?: Date,
  returnDate?: Date,
  notes?: string,
  returnNotes?: string,
  boutiqueId: ObjectId (FK → boutiques, required),
  deliveryPersonId: ObjectId (FK → users, required),
  createdAt: Date,
  updatedAt: Date
}
```

#### `deliveryItems`
```typescript
{
  _id: ObjectId,
  quantity: number (required),
  deliveredQuantity: number (default: 0),
  returnedQuantity: number (default: 0),
  deliveryId: ObjectId (FK → deliveries, required),
  warehouseProductId: ObjectId (FK → warehouseProducts, required),
  createdAt: Date,
  updatedAt: Date
}
```

#### `deliveryPersonStocks`
```typescript
{
  _id: ObjectId,
  quantity: number (required),
  reservedQuantity: number (default: 0),
  deliveryPersonId: ObjectId (FK → users, required),
  warehouseProductId: ObjectId (FK → warehouseProducts, required),
  createdAt: Date,
  updatedAt: Date
}
```

#### `replenishmentRequests`
```typescript
{
  _id: ObjectId,
  quantity: number (required),
  reason?: string,
  status: ReplenishmentStatus (required),
  notes?: string,
  deliveryPersonId: ObjectId (FK → users, required),
  warehouseProductId: ObjectId (FK → warehouseProducts, required),
  processedById?: ObjectId (FK → users),
  createdAt: Date,
  updatedAt: Date
}
```

#### `productReturns`
```typescript
{
  _id: ObjectId,
  quantity: number (required),
  condition: ReturnCondition (required),
  reason?: string,
  status: ReturnStatus (required),
  notes?: string,
  deliveryPersonId: ObjectId (FK → users, required),
  warehouseProductId: ObjectId (FK → warehouseProducts, required),
  processedById?: ObjectId (FK → users),
  createdAt: Date,
  updatedAt: Date
}
```

#### `deliveryZones`
```typescript
{
  _id: ObjectId,
  name: string (required),
  description?: string,
  color: string (required, hex),
  boutiqueId: ObjectId (FK → boutiques, required),
  boundaries: {
    type: 'Polygon',
    coordinates: number[][][]
  },
  center: {
    latitude: number (required),
    longitude: number (required)
  },
  radius?: number,
  isActive: boolean (default: true),
  deliveryFee?: number,
  estimatedDeliveryTime?: number,
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `boutiqueId`
- `isActive`
- `boundaries` (2dsphere for geospatial queries)

#### `dailyClosures`
```typescript
{
  _id: ObjectId,
  deliveryPersonId: ObjectId (FK → users, required),
  date: Date (required),
  closedBy: ObjectId (FK → users, required),
  closedAt: Date (required),
  totalOrders: number (default: 0),
  completedOrders: number (default: 0),
  totalAmount: number (default: 0),
  paidAmount: number (default: 0),
  unpaidAmount: number (default: 0),
  cashCollected: number (default: 0),
  difference: number (default: 0),
  balanceEncaisse: number (default: 0),
  balanceRemaining: number (default: 0),
  notes?: string,
  orders: ObjectId[] (FK → orders),
  createdAt: Date,
  updatedAt: Date
}
```

---

### 💰 **Module Paiements & Finances**

#### `payments`
```typescript
{
  _id: ObjectId,
  amount: number (required),
  paymentMethod: PaymentMethod (required),
  status: PaymentStatus (required),
  reference?: string,
  notes?: string,
  orderId?: ObjectId (FK → orders),
  cashierId: ObjectId (FK → users, required),
  boutiqueId?: ObjectId (FK → boutiques),
  deliveryPersonId?: ObjectId (FK → users),
  commissionAmount?: number,
  cashierSessionId?: ObjectId (FK → cashierSessions),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `cashierId`
- `boutiqueId`
- `orderId`
- `status`
- `createdAt`

#### `commissions`
```typescript
{
  _id: ObjectId,
  paymentId: ObjectId (FK → payments, required),
  deliveryPersonId: ObjectId (FK → users, required),
  amount: number (required),
  percentage: number (required),
  status: CommissionStatus (required),
  paidAt?: Date,
  notes?: string,
  createdAt: Date,
  updatedAt: Date
}
```

#### `cashierSessions`
```typescript
{
  _id: ObjectId,
  cashierId: ObjectId (FK → users, required),
  boutiqueId?: ObjectId (FK → boutiques),
  openedAt: Date (required),
  closedAt?: Date,
  openingBalance: number (required),
  closingBalance?: number,
  expectedBalance?: number,
  difference?: number,
  totalSales: number (default: 0),
  totalTransactions: number (default: 0),
  totalCash?: number,
  totalCard?: number,
  totalMobile?: number,
  status: 'OPEN' | 'CLOSED' (required),
  notes?: string,
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `cashierId`
- `boutiqueId`
- `status`
- `openedAt`

#### `financialReports`
```typescript
{
  _id: ObjectId,
  reportType: ReportType (required),
  period: string (required),
  startDate: Date (required),
  endDate: Date (required),
  totalSales: number (default: 0),
  totalCommissions: number (default: 0),
  totalPayments: number (default: 0),
  netRevenue: number (default: 0),
  boutiqueId?: ObjectId (FK → boutiques),
  generatedBy: ObjectId (FK → users, required),
  data?: string (JSON),
  createdAt: Date,
  updatedAt: Date
}
```

#### `deliveryValidations`
```typescript
{
  _id: ObjectId,
  orderId: ObjectId (FK → orders, required),
  deliveryPersonId: ObjectId (FK → users, required),
  cashierId: ObjectId (FK → users, required),
  validationType: ValidationType (required),
  amount: number (required),
  status: ValidationStatus (required),
  validatedAt?: Date,
  notes?: string,
  createdAt: Date,
  updatedAt: Date
}
```

---

### 📱 **Module WhatsApp**

#### `whatsappMessages`
```typescript
{
  _id: ObjectId,
  messageId: string (unique, required),
  fromNumber: string (required),
  fromName?: string,
  groupId?: string,
  groupName?: string,
  messageText: string (required),
  messageType: WhatsAppMessageType (required),
  isOrder: boolean (default: false),
  processed: boolean (default: false),
  processedAt?: Date,
  orderId?: ObjectId (FK → orders),
  clientId?: ObjectId (FK → clients),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `messageId` (unique)
- `fromNumber`
- `isOrder`
- `processed`
- `orderId`

#### `whatsappResponses`
```typescript
{
  _id: ObjectId,
  messageId: ObjectId (FK → whatsappMessages, required),
  responseText: string (required),
  responseType: WhatsAppResponseType (required),
  sentAt: Date (required),
  status: WhatsAppStatus (required),
  errorMessage?: string,
  createdAt: Date,
  updatedAt: Date
}
```

#### `whatsappClients`
```typescript
{
  _id: ObjectId,
  phoneNumber: string (unique, required),
  name?: string,
  isActive: boolean (default: true),
  lastMessageAt?: Date,
  totalOrders: number (default: 0),
  createdAt: Date,
  updatedAt: Date
}
```

#### `whatsappGroups`
```typescript
{
  _id: ObjectId,
  groupId: string (unique, required),
  groupName: string (required),
  isActive: boolean (default: true),
  isOrderGroup: boolean (default: false),
  description?: string,
  createdAt: Date,
  updatedAt: Date
}
```

---

### 🔔 **Module Notifications**

#### `notifications`
```typescript
{
  _id: ObjectId,
  type: NotificationType (required),
  title: string (required),
  message: string (required),
  status: NotificationStatus (required),
  recipientId: ObjectId (FK → users, required),
  senderId?: ObjectId (FK → users),
  relatedEntityId?: ObjectId,
  relatedEntityType?: string,
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `recipientId`
- `status`
- `type`
- `createdAt`

---

### ⚙️ **Module Configuration**

#### `deliveryPricings`
```typescript
{
  _id: ObjectId,
  name: string (required),
  description?: string,
  minDistance?: number,
  maxDistance?: number,
  minWeight?: number,
  maxWeight?: number,
  basePrice: number (required),
  pricePerKm?: number,
  pricePerKg?: number,
  isActive: boolean (default: true),
  createdAt: Date,
  updatedAt: Date
}
```

---

## 🔑 Clés Étrangères Principales

| Collection | Clé Étrangère | Référence |
|------------|---------------|-----------|
| `users` | `boutiqueId` | `boutiques._id` |
| `users` | `deliveryZoneIds[]` | `deliveryZones._id` |
| `categories` | `boutiqueId` | `boutiques._id` |
| `warehouseProducts` | `categoryId` | `categories._id` |
| `stockItems` | `warehouseProductId` | `warehouseProducts._id` |
| `stockItems` | `boutiqueId` | `boutiques._id` |
| `orders` | `clientId` | `clients._id` |
| `orders` | `boutiqueId` | `boutiques._id` |
| `orders` | `assignedToId` | `users._id` |
| `orderItems` | `orderId` | `orders._id` |
| `orderItems` | `warehouseProductId` | `warehouseProducts._id` |
| `payments` | `cashierId` | `users._id` |
| `payments` | `orderId` | `orders._id` |
| `commissions` | `paymentId` | `payments._id` |
| `commissions` | `deliveryPersonId` | `users._id` |

---

## 📈 Indexes Recommandés

### Indexes de Performance
```javascript
// Recherche textuelle produits
db.warehouseProducts.createIndex({ name: "text", description: "text" })

// Recherche géospatiale
db.clients.createIndex({ latitude: 1, longitude: 1 })
db.orders.createIndex({ latitude: 1, longitude: 1 })
db.deliveryZones.createIndex({ boundaries: "2dsphere" })

// Requêtes fréquentes
db.orders.createIndex({ status: 1, createdAt: -1 })
db.orders.createIndex({ boutiqueId: 1, status: 1 })
db.payments.createIndex({ cashierId: 1, createdAt: -1 })
db.notifications.createIndex({ recipientId: 1, status: 1, createdAt: -1 })
```

---

## 🔄 Relations et Contraintes

### Relations 1-N (Un à Plusieurs)
- `Boutique` → `User` (gestionnaires, caissières)
- `Boutique` → `Order` (commandes)
- `Boutique` → `StockItem` (stock)
- `User` → `Order` (commandes créées/gérées)
- `Order` → `OrderItem` (articles)
- `Order` → `OrderStatusHistory` (historique)

### Relations N-N (Plusieurs à Plusieurs)
- `User` ↔ `DeliveryZone` (via `deliveryZoneIds[]`)
- `Order` ↔ `WarehouseProduct` (via `OrderItem`)

### Contraintes d'Intégrité
- `email` unique dans `users`
- `orderNumber` unique dans `orders`
- `phone` unique dans `clients`
- `boutiquePhone` unique dans `boutiques`
- Compound unique: `{warehouseProductId, boutiqueId}` dans `stockItems`

---

**Dernière mise à jour** : 2025-01-27

