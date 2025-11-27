# 📐 Diagrammes UML - Intech Stock

## 📋 Table des Matières

1. [Diagramme de Classes](#diagramme-de-classes)
2. [Diagramme de Cas d'Utilisation](#diagramme-de-cas-dutilisation)
3. [Diagramme de Séquence](#diagramme-de-séquence)
4. [Diagramme d'Activité](#diagramme-dactivité)
5. [Diagramme de Composants](#diagramme-de-composants)

---

## 🏗️ Diagramme de Classes

```mermaid
classDiagram
    class User {
        +ObjectId _id
        +string email
        +string password
        +string firstName
        +string lastName
        +string phone
        +UserRole role
        +boolean isActive
        +ObjectId boutiqueId
        +ObjectId[] deliveryZoneIds
        +number currentBalance
        +Date createdAt
        +Date updatedAt
        +authenticate()
        +hasPermission()
        +getBoutique()
    }
    
    class Boutique {
        +ObjectId _id
        +string name
        +string email
        +string address
        +string phone
        +string boutiquePhone
        +boolean isActive
        +Date createdAt
        +Date updatedAt
        +getStock()
        +getOrders()
        +getDeliveryPersons()
    }
    
    class WarehouseProduct {
        +ObjectId _id
        +string name
        +string description
        +string unit
        +string imageUrl
        +number price
        +number currentStock
        +number minStock
        +number maxStock
        +ObjectId categoryId
        +Date createdAt
        +Date updatedAt
        +checkStockLevel()
        +updateStock()
        +isLowStock()
    }
    
    class Category {
        +ObjectId _id
        +string name
        +string description
        +ObjectId boutiqueId
        +Date createdAt
        +Date updatedAt
        +getProducts()
    }
    
    class StockItem {
        +ObjectId _id
        +number quantity
        +number reservedQuantity
        +ObjectId warehouseProductId
        +ObjectId boutiqueId
        +Date createdAt
        +Date updatedAt
        +reserve()
        +release()
        +updateQuantity()
    }
    
    class StockAssignment {
        +ObjectId _id
        +number quantity
        +AssignmentStatus status
        +string notes
        +ObjectId warehouseProductId
        +ObjectId boutiqueId
        +ObjectId assignedById
        +Date createdAt
        +Date updatedAt
        +approve()
        +reject()
        +process()
    }
    
    class Client {
        +ObjectId _id
        +string firstName
        +string lastName
        +string email
        +string phone
        +string address
        +number latitude
        +number longitude
        +boolean isActive
        +Date createdAt
        +Date updatedAt
        +getOrders()
        +getLocation()
    }
    
    class Order {
        +ObjectId _id
        +string orderNumber
        +OrderStatus status
        +number totalAmount
        +string notes
        +string deliveryAddress
        +number latitude
        +number longitude
        +OrderSource source
        +ObjectId clientId
        +ObjectId boutiqueId
        +ObjectId assignedToId
        +Date createdAt
        +Date updatedAt
        +calculateTotal()
        +updateStatus()
        +assignDeliveryPerson()
        +cancel()
    }
    
    class OrderItem {
        +ObjectId _id
        +number quantity
        +number unitPrice
        +number totalPrice
        +ObjectId orderId
        +ObjectId warehouseProductId
        +Date createdAt
        +Date updatedAt
        +calculateTotal()
    }
    
    class Payment {
        +ObjectId _id
        +number amount
        +PaymentMethod paymentMethod
        +PaymentStatus status
        +ObjectId orderId
        +ObjectId cashierId
        +ObjectId boutiqueId
        +ObjectId deliveryPersonId
        +number commissionAmount
        +Date createdAt
        +Date updatedAt
        +process()
        +refund()
        +calculateCommission()
    }
    
    class Commission {
        +ObjectId _id
        +ObjectId paymentId
        +ObjectId deliveryPersonId
        +number amount
        +number percentage
        +CommissionStatus status
        +Date paidAt
        +Date createdAt
        +Date updatedAt
        +pay()
        +cancel()
    }
    
    class CashierSession {
        +ObjectId _id
        +ObjectId cashierId
        +ObjectId boutiqueId
        +Date openedAt
        +Date closedAt
        +number openingBalance
        +number closingBalance
        +number totalSales
        +number totalTransactions
        +string status
        +Date createdAt
        +Date updatedAt
        +open()
        +close()
        +addPayment()
        +calculateDifference()
    }
    
    class DeliveryZone {
        +ObjectId _id
        +string name
        +string description
        +string color
        +ObjectId boutiqueId
        +object boundaries
        +object center
        +number radius
        +boolean isActive
        +number deliveryFee
        +number estimatedDeliveryTime
        +Date createdAt
        +Date updatedAt
        +containsPoint()
        +assignDeliveryPerson()
        +calculateFee()
    }
    
    class WhatsAppMessage {
        +ObjectId _id
        +string messageId
        +string fromNumber
        +string messageText
        +WhatsAppMessageType messageType
        +boolean isOrder
        +boolean processed
        +ObjectId orderId
        +ObjectId clientId
        +Date createdAt
        +Date updatedAt
        +parse()
        +process()
        +createOrder()
    }
    
    class Notification {
        +ObjectId _id
        +NotificationType type
        +string title
        +string message
        +NotificationStatus status
        +ObjectId recipientId
        +ObjectId senderId
        +Date createdAt
        +Date updatedAt
        +send()
        +markAsRead()
        +archive()
    }
    
    %% Relations
    User "1" --> "*" Boutique : gère
    User "1" --> "*" Order : crée/gère
    User "1" --> "*" Payment : enregistre
    User "1" --> "*" CashierSession : ouvre
    User "1" --> "*" DeliveryZone : assigne
    
    Boutique "1" --> "*" Category : contient
    Boutique "1" --> "*" StockItem : possède
    Boutique "1" --> "*" Order : reçoit
    Boutique "1" --> "*" DeliveryZone : définit
    
    Category "1" --> "*" WarehouseProduct : classe
    
    WarehouseProduct "1" --> "*" StockItem : stocké_dans
    WarehouseProduct "1" --> "*" StockAssignment : assigné_via
    WarehouseProduct "1" --> "*" OrderItem : commandé_dans
    
    Client "1" --> "*" Order : passe
    
    Order "1" --> "*" OrderItem : contient
    Order "1" --> "*" Payment : payé_via
    Order "1" --> "1" WhatsAppMessage : créé_via
    
    Payment "1" --> "*" Commission : génère
    
    WhatsAppMessage "1" --> "1" Client : envoie
```

---

## 👤 Diagramme de Cas d'Utilisation

```mermaid
graph TB
    Admin[👤 Administrateur]
    StockManager[👤 Gestionnaire Stock]
    BoutiqueManager[👤 Gestionnaire Boutique]
    Livreur[👤 Livreur]
    Caissiere[👤 Caissière]
    Client[👤 Client]
    
    subgraph "Gestion Utilisateurs"
        UC1[Créer Utilisateur]
        UC2[Modifier Utilisateur]
        UC3[Supprimer Utilisateur]
        UC4[Voir Utilisateurs]
    end
    
    subgraph "Gestion Stock"
        UC5[Gérer Produits Warehouse]
        UC6[Assigner Stock Boutique]
        UC7[Demander Réapprovisionnement]
        UC8[Voir Stock Central]
        UC9[Voir Stock Boutique]
    end
    
    subgraph "Gestion Commandes"
        UC10[Créer Commande]
        UC11[Modifier Commande]
        UC12[Assigner Livreur]
        UC13[Suivre Commande]
        UC14[Annuler Commande]
        UC15[Valider Livraison]
    end
    
    subgraph "Gestion Livraisons"
        UC16[Voir Commandes Assignées]
        UC17[Mettre à Jour Statut]
        UC18[Demander Réapprovisionnement]
        UC19[Gérer Retours]
        UC20[Clôturer Journée]
    end
    
    subgraph "Gestion Paiements"
        UC21[Enregistrer Paiement]
        UC22[Ouvrir Session Caisse]
        UC23[Fermer Session Caisse]
        UC24[Valider Livraison]
        UC25[Calculer Commissions]
    end
    
    subgraph "Gestion WhatsApp"
        UC26[Recevoir Message WhatsApp]
        UC27[Parser Commande WhatsApp]
        UC28[Créer Commande Automatique]
        UC29[Configurer WhatsApp]
    end
    
    subgraph "Gestion Zones"
        UC30[Créer Zone Livraison]
        UC31[Assigner Zone Livreur]
        UC32[Voir Carte Zones]
        UC33[Calculer Frais Livraison]
    end
    
    %% Admin
    Admin --> UC1
    Admin --> UC2
    Admin --> UC3
    Admin --> UC4
    Admin --> UC5
    Admin --> UC6
    Admin --> UC8
    Admin --> UC10
    Admin --> UC11
    Admin --> UC12
    Admin --> UC13
    Admin --> UC14
    Admin --> UC15
    Admin --> UC20
    Admin --> UC21
    Admin --> UC22
    Admin --> UC23
    Admin --> UC24
    Admin --> UC25
    Admin --> UC26
    Admin --> UC27
    Admin --> UC28
    Admin --> UC29
    Admin --> UC30
    Admin --> UC31
    Admin --> UC32
    Admin --> UC33
    
    %% Stock Manager
    StockManager --> UC5
    StockManager --> UC6
    StockManager --> UC8
    StockManager --> UC12
    StockManager --> UC29
    StockManager --> UC30
    StockManager --> UC32
    
    %% Boutique Manager
    BoutiqueManager --> UC7
    BoutiqueManager --> UC9
    BoutiqueManager --> UC10
    StockManager --> UC12
    BoutiqueManager --> UC13
    BoutiqueManager --> UC30
    BoutiqueManager --> UC31
    BoutiqueManager --> UC32
    
    %% Livreur
    Livreur --> UC16
    Livreur --> UC17
    Livreur --> UC18
    Livreur --> UC19
    
    %% Caissiere
    Caissiere --> UC21
    Caissiere --> UC22
    Caissiere --> UC23
    Caissiere --> UC24
    Caissiere --> UC20
    
    %% Client
    Client --> UC10
    Client --> UC13
    Client --> UC26
```

---

## 🔄 Diagramme de Séquence - Création Commande WhatsApp

```mermaid
sequenceDiagram
    participant Bot as Bot WhatsApp
    participant API as API WhatsApptu
    participant ClientService as Service Client
    participant ProductService as Service Produit
    participant OrderService as Service Commande
    participant DB as Base de Données
    participant Notification as Service Notification
    
    Bot->>API: POST /api/whatsapp/orders<br/>{clientPhone, boutiquePhone, products}
    API->>API: Vérifier clé API
    
    API->>ClientService: Rechercher/Créer Client
    ClientService->>DB: findOne({phone: clientPhone})
    alt Client existe
        DB-->>ClientService: Client trouvé
    else Client n'existe pas
        ClientService->>DB: insertOne(Client)
        DB-->>ClientService: Client créé
    end
    ClientService-->>API: Client
    
    API->>ProductService: Rechercher Produits
    loop Pour chaque produit
        ProductService->>DB: findOne({name: productName})
        DB-->>ProductService: Produit trouvé
    end
    ProductService-->>API: Liste Produits
    
    API->>OrderService: Créer Commande
    OrderService->>DB: insertOne(Order)
    DB-->>OrderService: Order créée
    
    OrderService->>DB: insertMany(OrderItems)
    DB-->>OrderService: OrderItems créés
    
    OrderService->>DB: updateOne(StockItem, -quantity)
    DB-->>OrderService: Stock mis à jour
    
    OrderService->>Notification: Créer Notification
    Notification->>DB: insertOne(Notification)
    DB-->>Notification: Notification créée
    
    OrderService-->>API: Commande créée
    API-->>Bot: 201 Created + Order
    
    Note over Bot,DB: Commande créée avec statut REQUESTED
```

---

## 🔄 Diagramme de Séquence - Processus de Livraison

```mermaid
sequenceDiagram
    participant Manager as Gestionnaire Boutique
    participant OrderService as Service Commande
    participant Livreur as Livreur
    participant Client as Client
    participant Caissiere as Caissière
    participant PaymentService as Service Paiement
    participant DB as Base de Données
    
    Manager->>OrderService: Assigner Commande à Livreur
    OrderService->>DB: updateOne(Order, {assignedToId, status: CONFIRMED})
    OrderService->>DB: insertOne(Notification)
    DB-->>OrderService: Commande assignée
    OrderService-->>Manager: Confirmation
    
    DB->>Livreur: Notification (Commande assignée)
    Livreur->>OrderService: Voir Commandes Assignées
    OrderService->>DB: find({assignedToId, status: CONFIRMED})
    DB-->>OrderService: Liste Commandes
    OrderService-->>Livreur: Commandes
    
    Livreur->>OrderService: Mettre à Jour Statut (PREPARING)
    OrderService->>DB: updateOne(Order, {status: PREPARING})
    OrderService->>DB: insertOne(OrderStatusHistory)
    DB-->>OrderService: Statut mis à jour
    
    Livreur->>OrderService: Mettre à Jour Statut (READY)
    OrderService->>DB: updateOne(Order, {status: READY})
    DB-->>OrderService: Statut mis à jour
    
    Livreur->>OrderService: Mettre à Jour Statut (IN_TRANSIT)
    OrderService->>DB: updateOne(Order, {status: IN_TRANSIT})
    DB-->>OrderService: Statut mis à jour
    
    Livreur->>OrderService: Mettre à Jour Statut (DELIVERED)
    OrderService->>DB: updateOne(Order, {status: DELIVERED, deliveredAt})
    DB-->>OrderService: Statut mis à jour
    
    Client->>Caissiere: Paiement Commande
    Caissiere->>PaymentService: Enregistrer Paiement
    PaymentService->>DB: insertOne(Payment)
    PaymentService->>DB: updateOne(Order, {status: PAID, paidAt})
    PaymentService->>DB: insertOne(Commission)
    DB-->>PaymentService: Paiement enregistré
    PaymentService-->>Caissiere: Confirmation
    
    Caissiere->>OrderService: Valider Livraison
    OrderService->>DB: updateOne(Order, {status: CLOSED, validatedAt, validatedBy})
    OrderService->>DB: insertOne(DeliveryValidation)
    DB-->>OrderService: Livraison validée
    OrderService-->>Caissiere: Confirmation
```

---

## 🔄 Diagramme de Séquence - Session Caisse

```mermaid
sequenceDiagram
    participant Caissiere as Caissière
    participant SessionService as Service Session
    participant PaymentService as Service Paiement
    participant DB as Base de Données
    
    Caissiere->>SessionService: Ouvrir Session
    SessionService->>DB: findOne({cashierId, status: OPEN})
    alt Session ouverte existe
        DB-->>SessionService: Session existante
        SessionService-->>Caissiere: Erreur: Session déjà ouverte
    else Aucune session ouverte
        SessionService->>DB: insertOne(CashierSession)
        DB-->>SessionService: Session créée
        SessionService-->>Caissiere: Session ouverte
    end
    
    loop Pendant la journée
        Caissiere->>PaymentService: Enregistrer Paiement
        PaymentService->>DB: insertOne(Payment)
        PaymentService->>DB: updateOne(CashierSession, {totalSales += amount, totalTransactions++})
        DB-->>PaymentService: Paiement enregistré
        PaymentService-->>Caissiere: Confirmation
    end
    
    Caissiere->>SessionService: Fermer Session
    SessionService->>DB: findOne({cashierId, status: OPEN})
    DB-->>SessionService: Session ouverte
    
    SessionService->>DB: aggregate([<br/>  {$match: {cashierId, createdAt: today}},<br/>  {$group: {total: {$sum: "$amount"}}}<br/>])
    DB-->>SessionService: Total ventes
    
    SessionService->>SessionService: Calculer expectedBalance<br/>= openingBalance + totalSales
    
    Caissiere->>SessionService: Saisir closingBalance
    SessionService->>SessionService: Calculer difference<br/>= closingBalance - expectedBalance
    
    SessionService->>DB: updateOne(CashierSession, {<br/>  status: CLOSED,<br/>  closedAt,<br/>  closingBalance,<br/>  expectedBalance,<br/>  difference<br/>})
    DB-->>SessionService: Session fermée
    SessionService-->>Caissiere: Confirmation + Rapport
```

---

## 📊 Diagramme d'Activité - Processus Réapprovisionnement

```mermaid
flowchart TD
    Start([Début: Livreur demande réapprovisionnement])
    
    Livreur[Livreur: Créer demande]
    CheckStock{Stock Warehouse<br/>suffisant?}
    CreateRequest[Créer ReplenishmentRequest<br/>status: PENDING]
    NotifyManager[Notifier Gestionnaire Stock]
    
    ManagerReview[Gestionnaire Stock:<br/>Examiner demande]
    Decision{Approuver?}
    
    Approve[Approuver demande<br/>status: APPROVED]
    Reject[Rejeter demande<br/>status: REJECTED<br/>+ notes]
    
    Process[Traiter demande<br/>status: PROCESSED]
    UpdateStock[Update WarehouseProduct<br/>currentStock -= quantity]
    UpdateDeliveryStock[Update DeliveryPersonStock<br/>quantity += quantity]
    
    NotifyLivreur[Notifier Livreur]
    End([Fin])
    
    Start --> Livreur
    Livreur --> CheckStock
    CheckStock -->|Oui| CreateRequest
    CheckStock -->|Non| NotifyLivreur
    CreateRequest --> NotifyManager
    NotifyManager --> ManagerReview
    ManagerReview --> Decision
    Decision -->|Oui| Approve
    Decision -->|Non| Reject
    Approve --> Process
    Process --> UpdateStock
    UpdateStock --> UpdateDeliveryStock
    UpdateDeliveryStock --> NotifyLivreur
    Reject --> NotifyLivreur
    NotifyLivreur --> End
```

---

## 🧩 Diagramme de Composants

```mermaid
graph TB
    subgraph "Frontend - Next.js"
        Pages[Pages React]
        Components[Composants UI]
        Hooks[Hooks Personnalisés]
        Context[Contextes]
    end
    
    subgraph "Backend - Next.js API Routes"
        AuthAPI[API Authentification]
        UsersAPI[API Utilisateurs]
        OrdersAPI[API Commandes]
        StockAPI[API Stock]
        PaymentAPI[API Paiements]
        WhatsAppAPI[API WhatsApp]
        ZonesAPI[API Zones]
    end
    
    subgraph "Services"
        AuthService[Service Authentification]
        OrderService[Service Commandes]
        StockService[Service Stock]
        PaymentService[Service Paiements]
        WhatsAppService[Service WhatsApp]
        NotificationService[Service Notifications]
    end
    
    subgraph "Base de Données"
        MongoDB[(MongoDB)]
        Collections[Collections]
    end
    
    subgraph "Externes"
        WhatsAppBot[Bot WhatsApp]
        EmailService[Service Email]
    end
    
    Pages --> Components
    Components --> Hooks
    Hooks --> Context
    Context --> AuthAPI
    Context --> UsersAPI
    Context --> OrdersAPI
    Context --> StockAPI
    Context --> PaymentAPI
    Context --> WhatsAppAPI
    Context --> ZonesAPI
    
    AuthAPI --> AuthService
    UsersAPI --> AuthService
    OrdersAPI --> OrderService
    StockAPI --> StockService
    PaymentAPI --> PaymentService
    WhatsAppAPI --> WhatsAppService
    ZonesAPI --> OrderService
    
    OrderService --> NotificationService
    PaymentService --> NotificationService
    StockService --> NotificationService
    
    AuthService --> MongoDB
    OrderService --> MongoDB
    StockService --> MongoDB
    PaymentService --> MongoDB
    WhatsAppService --> MongoDB
    NotificationService --> MongoDB
    
    MongoDB --> Collections
    
    WhatsAppBot --> WhatsAppAPI
    NotificationService --> EmailService
```

---

## 🔐 Diagramme de Déploiement

```mermaid
graph TB
    subgraph "Client"
        Browser[Navigateur Web]
        Mobile[Application Mobile]
    end
    
    subgraph "Frontend"
        NextJS[Next.js App<br/>Vercel/Server]
        Static[Fichiers Statiques]
    end
    
    subgraph "Backend"
        APIServer[API Routes<br/>Next.js Serverless]
        Auth[JWT Auth]
    end
    
    subgraph "Base de Données"
        MongoDB[(MongoDB Atlas<br/>ou Local)]
    end
    
    subgraph "Services Externes"
        WhatsApp[WhatsApp API]
        Email[Service Email]
    end
    
    Browser --> NextJS
    Mobile --> NextJS
    NextJS --> Static
    NextJS --> APIServer
    APIServer --> Auth
    APIServer --> MongoDB
    APIServer --> WhatsApp
    APIServer --> Email
```

---

**Dernière mise à jour** : 2025-01-27

