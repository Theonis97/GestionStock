import { ObjectId } from 'mongodb';
// ===== ENUMS =====

export enum UserRole {
  ADMIN = 'ADMIN',
  GESTIONNAIRE_STOCK = 'GESTIONNAIRE_STOCK',
  LIVREUR = 'LIVREUR',
  GESTIONNAIRE_BOUTIQUE = 'GESTIONNAIRE_BOUTIQUE',
  CAISSIERE_BOUTIQUE = 'CAISSIERE_BOUTIQUE'
}

export enum ReplenishmentStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  PROCESSED = 'PROCESSED'
}

export enum ReturnCondition {
  GOOD = 'GOOD',
  DAMAGED = 'DAMAGED',
  EXPIRED = 'EXPIRED',
  DEFECTIVE = 'DEFECTIVE'
}

export enum ReturnStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  PROCESSED = 'PROCESSED'
}

export enum AssignmentStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  COMPLETED = 'COMPLETED'
}

export enum DeliveryStatus {
  PENDING = 'PENDING',
  IN_TRANSIT = 'IN_TRANSIT',
  DELIVERED = 'DELIVERED',
  RETURNED = 'RETURNED',
  CANCELLED = 'CANCELLED'
}

export enum OrderStatus {
  REQUESTED = 'REQUESTED',
  CONFIRMED = 'CONFIRMED',
  PREPARING = 'PREPARING',
  READY = 'READY',
  PICKED_UP = 'PICKED_UP',
  IN_TRANSIT = 'IN_TRANSIT',
  DELIVERED = 'DELIVERED',
  PAID = 'PAID',
  CLOSED = 'CLOSED',
  CANCELLED = 'CANCELLED'
}

export enum OrderSource {
  MANUAL = 'MANUAL',
  WHATSAPP = 'WHATSAPP',
  WEBSITE = 'WEBSITE',
  PHONE = 'PHONE'
}

export enum NotificationType {
  REPLENISHMENT_REQUEST = 'REPLENISHMENT_REQUEST',
  ORDER_ASSIGNED = 'ORDER_ASSIGNED',
  STOCK_LOW = 'STOCK_LOW',
  DELIVERY_COMPLETED = 'DELIVERY_COMPLETED'
}

export enum NotificationStatus {
  UNREAD = 'UNREAD',
  READ = 'READ',
  ARCHIVED = 'ARCHIVED'
}

export enum PaymentMethod {
  CASH = 'CASH',
  CARD = 'CARD',
  MOBILE_MONEY = 'MOBILE_MONEY',
  BANK_TRANSFER = 'BANK_TRANSFER',
  CHECK = 'CHECK'
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
  CANCELLED = 'CANCELLED'
}

export enum CommissionStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  CANCELLED = 'CANCELLED'
}

export enum SessionStatus {
  ACTIVE = 'ACTIVE',
  CLOSED = 'CLOSED',
  SUSPENDED = 'SUSPENDED'
}

export enum ReportType {
  SALES = 'SALES',
  COMMISSIONS = 'COMMISSIONS',
  PAYMENTS = 'PAYMENTS',
  DELIVERY_PERFORMANCE = 'DELIVERY_PERFORMANCE',
  FINANCIAL_SUMMARY = 'FINANCIAL_SUMMARY'
}

export enum ValidationType {
  DELIVERY_CONFIRMATION = 'DELIVERY_CONFIRMATION',
  PAYMENT_COLLECTION = 'PAYMENT_COLLECTION',
  COMMISSION_VALIDATION = 'COMMISSION_VALIDATION',
  RETURN_PROCESSING = 'RETURN_PROCESSING'
}

export enum ValidationStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED'
}

export enum WhatsAppMessageType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  DOCUMENT = 'DOCUMENT',
  AUDIO = 'AUDIO',
  VIDEO = 'VIDEO',
  LOCATION = 'LOCATION',
  CONTACT = 'CONTACT'
}

export enum WhatsAppResponseType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  DOCUMENT = 'DOCUMENT',
  TEMPLATE = 'TEMPLATE'
}

export enum WhatsAppStatus {
  PENDING = 'PENDING',
  SENT = 'SENT',
  DELIVERED = 'DELIVERED',
  READ = 'READ',
  FAILED = 'FAILED'
}

// ===== MODELS =====

export interface OrganizationSettings {
  lowStockThreshold: number;
  commissionTemplate: string;
  modules: string[];
}

export interface Organization {
  _id: ObjectId;
  name: string;
  contactEmail: string;
  contactPhone?: string;
  ownerId: ObjectId;
  boutiqueIds: ObjectId[];
  settings: OrganizationSettings;
  createdAt: Date;
  updatedAt: Date;
}

export interface PhoneOtp {
  _id: ObjectId;
  phone: string;
  code: string;
  attempts: number;
  createdAt: Date;
  expiresAt: Date;
  lastSentAt: Date;
}

export interface User {
  _id: ObjectId;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  organizationId?: ObjectId;
  boutiqueId?: ObjectId;
  deliveryZoneIds?: ObjectId[]; // Zones attribuées au livreur
  currentBalance?: number; // Solde actuel du livreur (gains non encaissés)
  createdAt: Date;
  updatedAt: Date;
  licenseNumber?: string;
  vehiclePlate?: string;
  vehicleType?: string;
}

export interface Boutique {
  _id: ObjectId;
  name: string;
  email: string;
  address?: string;
  phone?: string;
  boutiquePhone?: string; // Numéro WhatsApp de la boutique
  description?: string;
  isActive: boolean;
  organizationId?: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface Category {
  _id: ObjectId;
  name: string;
  description?: string;
  boutiqueId?: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface WarehouseProduct {
  _id: ObjectId;
  name: string;
  description: string;
  unit: string;
  imageUrl: string;
  price: number;
  currentStock: number;
  minStock: number;
  maxStock: number;
  numberOfCartons: number;
  piecesPerCarton: number;
  categoryId: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface StockItem {
  _id: ObjectId;
  quantity: number;
  reservedQuantity: number;
  warehouseProductId: ObjectId;
  boutiqueId: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface StockAssignment {
  _id: ObjectId;
  quantity: number;
  status: AssignmentStatus;
  notes?: string;
  warehouseProductId: ObjectId;
  boutiqueId: ObjectId;
  assignedById: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface Delivery {
  _id: ObjectId;
  status: DeliveryStatus;
  deliveryDate?: Date;
  returnDate?: Date;
  notes?: string;
  returnNotes?: string;
  boutiqueId: ObjectId;
  deliveryPersonId: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface DeliveryItem {
  _id: ObjectId;
  quantity: number;
  deliveredQuantity: number;
  returnedQuantity: number;
  deliveryId: ObjectId;
  warehouseProductId: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface Client {
  _id: ObjectId;
  firstName: string;
  lastName: string;
  email?: string;
  phone: string;
  address?: string;
  latitude?: number;  // Coordonnées GPS du client
  longitude?: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Order {
  _id: ObjectId;
  orderNumber: string;
  status: OrderStatus;
  totalAmount: number;
  notes?: string;
  deliveryAddress?: string;
  deliveryNotes?: string;
  latitude?: number;  // Coordonnées GPS de livraison
  longitude?: number;
  requestedAt?: Date;
  confirmedAt?: Date;
  preparingAt?: Date;
  readyAt?: Date;
  pickedUpAt?: Date;
  deliveredAt?: Date;
  paidAt?: Date;
  paymentMethod?: string; // Méthode de paiement
  closedAt?: Date;
  cancelledAt?: Date;
  cancellationReason?: string;
  validatedAt?: Date; // Date de validation par la caissière
  validatedBy?: ObjectId; // ID de la caissière qui a validé
  source: OrderSource;
  whatsappMessageId?: ObjectId;
  clientId: ObjectId;
  boutiqueId: ObjectId;
  assignedToId?: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderItem {
  _id: ObjectId;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  orderId: ObjectId;
  warehouseProductId: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderStatusHistory {
  _id: ObjectId;
  status: OrderStatus;
  notes?: string;
  changedBy?: string;
  orderId: ObjectId;
  createdAt: Date;
}

export interface DeliveryPersonStock {
  _id: ObjectId;
  quantity: number;
  reservedQuantity: number;
  deliveryPersonId: ObjectId;
  warehouseProductId: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReplenishmentRequest {
  _id: ObjectId;
  quantity: number;
  reason?: string;
  status: ReplenishmentStatus;
  notes?: string;
  deliveryPersonId: ObjectId;
  warehouseProductId: ObjectId;
  processedById?: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductReturn {
  _id: ObjectId;
  quantity: number;
  condition: ReturnCondition;
  reason?: string;
  status: ReturnStatus;
  notes?: string;
  deliveryPersonId: ObjectId;
  warehouseProductId: ObjectId;
  processedById?: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface Notification {
  _id: ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  status: NotificationStatus;
  recipientId: ObjectId;
  senderId?: ObjectId;
  relatedEntityId?: ObjectId;
  relatedEntityType?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Payment {
  _id: ObjectId;
  amount: number;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  reference?: string;
  notes?: string;
  orderId?: ObjectId;
  cashierId: ObjectId;
  boutiqueId?: ObjectId;
  deliveryPersonId?: ObjectId;
  commissionAmount?: number;
  cashierSessionId?: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface Commission {
  _id: ObjectId;
  paymentId: ObjectId;
  deliveryPersonId: ObjectId;
  amount: number;
  percentage: number;
  status: CommissionStatus;
  paidAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DeliveryPricing {
  _id: ObjectId;
  name: string;
  description?: string;
  minDistance?: number;
  maxDistance?: number;
  minWeight?: number;
  maxWeight?: number;
  basePrice: number;
  pricePerKm?: number;
  pricePerKg?: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CashierSession {
  _id: ObjectId;
  cashierId: ObjectId;
  boutiqueId?: ObjectId;
  openedAt: Date;
  closedAt?: Date;
  openingBalance: number;
  closingBalance?: number;
  expectedBalance?: number;
  difference?: number;
  totalSales: number;
  totalTransactions: number;
  totalCash?: number;
  totalCard?: number;
  totalMobile?: number;
  status: 'OPEN' | 'CLOSED';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface FinancialReport {
  _id: ObjectId;
  reportType: ReportType;
  period: string;
  startDate: Date;
  endDate: Date;
  totalSales: number;
  totalCommissions: number;
  totalPayments: number;
  netRevenue: number;
  boutiqueId?: ObjectId;
  generatedBy: ObjectId;
  data?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DeliveryValidation {
  _id: ObjectId;
  orderId: ObjectId;
  deliveryPersonId: ObjectId;
  cashierId: ObjectId;
  validationType: ValidationType;
  amount: number;
  status: ValidationStatus;
  validatedAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface WhatsAppMessage {
  _id: ObjectId;
  messageId: string;
  fromNumber: string;
  fromName?: string;
  groupId?: string;
  groupName?: string;
  messageText: string;
  messageType: WhatsAppMessageType;
  isOrder: boolean;
  processed: boolean;
  processedAt?: Date;
  orderId?: ObjectId;
  clientId?: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface WhatsAppResponse {
  _id: ObjectId;
  messageId: ObjectId;
  responseText: string;
  responseType: WhatsAppResponseType;
  sentAt: Date;
  status: WhatsAppStatus;
  errorMessage?: string;
}

export interface WhatsAppClient {
  _id: ObjectId;
  phoneNumber: string;
  name?: string;
  isActive: boolean;
  lastMessageAt?: Date;
  totalOrders: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface WhatsAppGroup {
  _id: ObjectId;
  groupId: string;
  groupName: string;
  isActive: boolean;
  isOrderGroup: boolean;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DeliveryZone {
  _id: ObjectId;
  name: string;
  description?: string;
  color: string; // Couleur pour affichage sur la carte (#FF5733)
  boutiqueId: ObjectId; // Boutique associée
  boundaries: {
    type: 'Polygon';
    coordinates: number[][][]; // Format GeoJSON
  };
  center: {
    latitude: number;
    longitude: number;
  };
  radius?: number; // Rayon en km si zone circulaire
  isActive: boolean;
  deliveryFee?: number; // Frais de livraison pour cette zone
  estimatedDeliveryTime?: number; // Temps estimé en minutes
  createdAt: Date;
  updatedAt: Date;
}

export interface DailyClosures {
  _id: ObjectId;
  deliveryPersonId: ObjectId;
  date: Date;
  closedBy: ObjectId;
  closedAt: Date;
  totalOrders: number;
  completedOrders: number;
  totalAmount: number;
  paidAmount: number;
  unpaidAmount: number;
  cashCollected: number;
  difference: number;
  balanceEncaisse: number; // Montant à déposer en caisse (total - commissions)
  balanceRemaining: number; // Solde restant après encaissement (devrait être 0)
  totalCommission?: number; // Total des commissions du livreur
  commissionDetails?: Array<{ // Détail des commissions par commande
    orderAmount: number;
    commission: number;
    toDeposit: number;
  }>;
  notes?: string;
  orders: ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

// ===== INPUT TYPES =====

export interface CreateUserInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role?: UserRole;
  boutiqueId?: string;
  licenseNumber?: string;
  vehiclePlate?: string;
  vehicleType?: string;
}

export interface CreateBoutiqueInput {
  name: string;
  email: string;
  address?: string;
  phone?: string;
  description?: string;
}

export interface CreateCategoryInput {
  name: string;
  description?: string;
  boutiqueId?: string;
}

export interface CreateWarehouseProductInput {
  name: string;
  description: string;
  unit: string;
  imageUrl: string;
  price: number;
  currentStock?: number;
  minStock?: number;
  maxStock?: number;
  numberOfCartons?: number;
  piecesPerCarton?: number;
  categoryId: string;
}

export interface CreateClientInput {
  firstName: string;
  lastName: string;
  email?: string;
  phone: string;
  address?: string;
}

export interface CreateOrderInput {
  orderNumber: string;
  status?: OrderStatus;
  totalAmount?: number;
  notes?: string;
  deliveryAddress?: string;
  deliveryNotes?: string;
  source?: OrderSource;
  whatsappMessageId?: string;
  clientId: string;
  boutiqueId: string;
  assignedToId?: string;
}

export interface CreateOrderItemInput {
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  orderId: string;
  warehouseProductId: string;
}

// ===== RESPONSE TYPES =====

export interface UserResponse {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  boutiqueId?: string;
  createdAt: string;
  updatedAt: string;
  licenseNumber?: string;
  vehiclePlate?: string;
  vehicleType?: string;
}

export interface AuthResponse {
  token: string;
  user: UserResponse;
}
