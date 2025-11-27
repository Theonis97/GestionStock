import { MongoClient, Db, Collection } from 'mongodb';
import {
  User,
  Boutique,
  Category,
  WarehouseProduct,
  StockItem,
  StockAssignment,
  Delivery,
  DeliveryItem,
  Client,
  Order,
  OrderItem,
  OrderStatusHistory,
  DeliveryPersonStock,
  ReplenishmentRequest,
  ProductReturn,
  Notification,
  Payment,
  Commission,
  DeliveryPricing,
  CashierSession,
  FinancialReport,
  DeliveryValidation,
  WhatsAppMessage,
  WhatsAppResponse,
  WhatsAppClient,
  WhatsAppGroup,
  DeliveryZone,
  DailyClosures,
  Organization,
  PhoneOtp
} from './models';
class MongoDBClient {
  private client: MongoClient;
  private db: Db | null = null;
  private isConnected = false;

  constructor() {
    const uri = process.env.DATABASE_URL || 'mongodb://localhost:27017/intech-stock?directConnection=true';
    this.client = new MongoClient(uri);
  }

  async connect(): Promise<void> {
    if (!this.isConnected) {
      await this.client.connect();
      this.db = this.client.db('intech-stock');
      this.isConnected = true;
      console.log('✅ Connexion MongoDB établie');
    }
  }

  async disconnect(): Promise<void> {
    if (this.isConnected) {
      await this.client.close();
      this.isConnected = false;
      console.log('🔌 Connexion MongoDB fermée');
    }
  }

  private getDb(): Db {
    if (!this.db) {
      throw new Error('Database not connected. Call connect() first.');
    }
    return this.db;
  }

  // Collections
  get users(): Collection<User> {
    return this.getDb().collection<User>('users');
  }

  get boutiques(): Collection<Boutique> {
    return this.getDb().collection<Boutique>('boutiques');
  }

  get organizations(): Collection<Organization> {
    return this.getDb().collection<Organization>('organizations');
  }

  get categories(): Collection<Category> {
    return this.getDb().collection<Category>('categories');
  }

  get warehouseProducts(): Collection<WarehouseProduct> {
    return this.getDb().collection<WarehouseProduct>('warehouseProducts');
  }

  get stockItems(): Collection<StockItem> {
    return this.getDb().collection<StockItem>('stockItems');
  }

  get stockAssignments(): Collection<StockAssignment> {
    return this.getDb().collection<StockAssignment>('stockAssignments');
  }

  get deliveries(): Collection<Delivery> {
    return this.getDb().collection<Delivery>('deliveries');
  }

  get deliveryItems(): Collection<DeliveryItem> {
    return this.getDb().collection<DeliveryItem>('deliveryItems');
  }

  get clients(): Collection<Client> {
    return this.getDb().collection<Client>('clients');
  }

  get orders(): Collection<Order> {
    return this.getDb().collection<Order>('orders');
  }

  get orderItems(): Collection<OrderItem> {
    return this.getDb().collection<OrderItem>('orderItems');
  }

  get orderStatusHistories(): Collection<OrderStatusHistory> {
    return this.getDb().collection<OrderStatusHistory>('orderStatusHistories');
  }

  get deliveryPersonStocks(): Collection<DeliveryPersonStock> {
    return this.getDb().collection<DeliveryPersonStock>('deliveryPersonStocks');
  }

  get replenishmentRequests(): Collection<ReplenishmentRequest> {
    return this.getDb().collection<ReplenishmentRequest>('replenishmentRequests');
  }

  get productReturns(): Collection<ProductReturn> {
    return this.getDb().collection<ProductReturn>('productReturns');
  }

  get notifications(): Collection<Notification> {
    return this.getDb().collection<Notification>('notifications');
  }

  get payments(): Collection<Payment> {
    return this.getDb().collection<Payment>('payments');
  }

  get commissions(): Collection<Commission> {
    return this.getDb().collection<Commission>('commissions');
  }

  get deliveryPricings(): Collection<DeliveryPricing> {
    return this.getDb().collection<DeliveryPricing>('deliveryPricings');
  }

  get cashierSessions(): Collection<CashierSession> {
    return this.getDb().collection<CashierSession>('cashierSessions');
  }

  get financialReports(): Collection<FinancialReport> {
    return this.getDb().collection<FinancialReport>('financialReports');
  }

  get deliveryValidations(): Collection<DeliveryValidation> {
    return this.getDb().collection<DeliveryValidation>('deliveryValidations');
  }

  get whatsappMessages(): Collection<WhatsAppMessage> {
    return this.getDb().collection<WhatsAppMessage>('whatsappMessages');
  }

  get whatsappResponses(): Collection<WhatsAppResponse> {
    return this.getDb().collection<WhatsAppResponse>('whatsappResponses');
  }

  get whatsappClients(): Collection<WhatsAppClient> {
    return this.getDb().collection<WhatsAppClient>('whatsappClients');
  }

  get whatsappGroups(): Collection<WhatsAppGroup> {
    return this.getDb().collection<WhatsAppGroup>('whatsappGroups');
  }

  get deliveryZones(): Collection<DeliveryZone> {
    return this.getDb().collection<DeliveryZone>('deliveryZones');
  }

  get dailyClosures(): Collection<DailyClosures> {
    return this.getDb().collection<DailyClosures>('dailyClosures');
  }

  get phoneOtps(): Collection<PhoneOtp> {
    return this.getDb().collection<PhoneOtp>('phoneOtps');
  }
}

// Singleton instance
const mongoClient = new MongoDBClient();

export default mongoClient;
