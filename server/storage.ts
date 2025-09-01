import { 
  type User, 
  type InsertUser, 
  type Forecast, 
  type InsertForecast,
  type ForecastData,
  type InsertForecastData,
  type InventoryData,
  type InsertInventoryData,
  type ActualSalesData,
  type BacklogData,
  type ShipmentData,
  type ValidationIssue,
  type InsertValidationIssue
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Forecast methods
  createForecast(forecast: InsertForecast): Promise<Forecast>;
  getForecast(id: string): Promise<Forecast | undefined>;
  getForecastsByUser(userId: string): Promise<Forecast[]>;
  updateForecastStatus(id: string, status: string, results?: any): Promise<void>;
  
  // Forecast data methods
  createForecastData(data: InsertForecastData[]): Promise<ForecastData[]>;
  getForecastData(forecastId: string): Promise<ForecastData[]>;
  
  // Inventory methods
  createInventoryData(data: InsertInventoryData[]): Promise<InventoryData[]>;
  getInventoryData(): Promise<InventoryData[]>;
  getInventoryByPart(partNumber: string): Promise<InventoryData[]>;
  
  // Sales data methods
  getActualSalesData(): Promise<ActualSalesData[]>;
  getActualSalesByPart(partNumber: string): Promise<ActualSalesData[]>;
  
  // Backlog methods
  getBacklogData(): Promise<BacklogData[]>;
  getBacklogByPart(partNumber: string): Promise<BacklogData[]>;
  
  // Shipment methods
  getShipmentData(): Promise<ShipmentData[]>;
  getShipmentByPart(partNumber: string): Promise<ShipmentData[]>;
  
  // Validation issues
  createValidationIssues(issues: InsertValidationIssue[]): Promise<ValidationIssue[]>;
  getValidationIssues(forecastId: string): Promise<ValidationIssue[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private forecasts: Map<string, Forecast>;
  private forecastData: Map<string, ForecastData>;
  private inventoryData: Map<string, InventoryData>;
  private actualSalesData: Map<string, ActualSalesData>;
  private backlogData: Map<string, BacklogData>;
  private shipmentData: Map<string, ShipmentData>;
  private validationIssues: Map<string, ValidationIssue>;

  constructor() {
    this.users = new Map();
    this.forecasts = new Map();
    this.forecastData = new Map();
    this.inventoryData = new Map();
    this.actualSalesData = new Map();
    this.backlogData = new Map();
    this.shipmentData = new Map();
    this.validationIssues = new Map();
    
    this.initializeData();
  }

  private initializeData() {
    // Create admin user
    const adminUser: User = {
      id: randomUUID(),
      username: "Admin",
      password: "Admin", // In production, this should be hashed
      role: "admin",
      createdAt: new Date(),
    };
    this.users.set(adminUser.id, adminUser);

    // Initialize sample data
    this.createSampleInventoryData();
    this.createSampleSalesData();
    this.createSampleBacklogData();
    this.createSampleShipmentData();
  }

  private createSampleInventoryData() {
    const sampleInventory: InventoryData[] = [
      // High stock, stagnant (90-180 days) - should trigger validation issue
      {
        id: randomUUID(),
        partNumber: "ABC-12345",
        distributor: "TechDist Inc",
        stockLevel: "5000",
        lastMovementDate: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000),
        movementVelocity: "0.2",
        dormancyPeriod: 120,
        classification: "90-180"
      },
      // Very stagnant inventory (180-365 days) - high risk
      {
        id: randomUUID(),
        partNumber: "DEF-67890",
        distributor: "GlobalTech",
        stockLevel: "8000",
        lastMovementDate: new Date(Date.now() - 250 * 24 * 60 * 60 * 1000),
        movementVelocity: "0.05",
        dormancyPeriod: 250,
        classification: "180-365"
      },
      // Medium dormancy (60-90 days)
      {
        id: randomUUID(),
        partNumber: "GHI-11111",
        distributor: "MegaSupply",
        stockLevel: "3000",
        lastMovementDate: new Date(Date.now() - 75 * 24 * 60 * 60 * 1000),
        movementVelocity: "0.8",
        dormancyPeriod: 75,
        classification: "60-90"
      },
      // Active item (30-60 days) - healthy
      {
        id: randomUUID(),
        partNumber: "JKL-22222",
        distributor: "QuickMove Corp",
        stockLevel: "1200",
        lastMovementDate: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000),
        movementVelocity: "2.1",
        dormancyPeriod: 45,
        classification: "30-60"
      },
      // Very old inventory (365+ days) - critical
      {
        id: randomUUID(),
        partNumber: "MNO-33333",
        distributor: "SlowTech Ltd",
        stockLevel: "15000",
        lastMovementDate: new Date(Date.now() - 400 * 24 * 60 * 60 * 1000),
        movementVelocity: "0.01",
        dormancyPeriod: 400,
        classification: "365+"
      },
      // New item with movement (0-30 days)
      {
        id: randomUUID(),
        partNumber: "PQR-44444",
        distributor: "FastTrack Inc",
        stockLevel: "800",
        lastMovementDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        movementVelocity: "3.2",
        dormancyPeriod: 15,
        classification: "0-30"
      }
    ];

    sampleInventory.forEach(item => {
      this.inventoryData.set(item.id, item);
    });
  }

  private createSampleSalesData() {
    const sampleSales: ActualSalesData[] = [
      // Historical sales for ABC-12345 showing declining trend
      { id: randomUUID(), partNumber: "ABC-12345", distributor: "TechDist Inc", month: 8, year: 2024, quantity: "120" },
      { id: randomUUID(), partNumber: "ABC-12345", distributor: "TechDist Inc", month: 9, year: 2024, quantity: "110" },
      { id: randomUUID(), partNumber: "ABC-12345", distributor: "TechDist Inc", month: 10, year: 2024, quantity: "95" },
      { id: randomUUID(), partNumber: "ABC-12345", distributor: "TechDist Inc", month: 11, year: 2024, quantity: "80" },
      { id: randomUUID(), partNumber: "ABC-12345", distributor: "TechDist Inc", month: 12, year: 2024, quantity: "75" },
      
      // DEF-67890 with very low actual sales vs inventory
      { id: randomUUID(), partNumber: "DEF-67890", distributor: "GlobalTech", month: 10, year: 2024, quantity: "25" },
      { id: randomUUID(), partNumber: "DEF-67890", distributor: "GlobalTech", month: 11, year: 2024, quantity: "30" },
      { id: randomUUID(), partNumber: "DEF-67890", distributor: "GlobalTech", month: 12, year: 2024, quantity: "20" },
      
      // GHI-11111 with steady moderate sales
      { id: randomUUID(), partNumber: "GHI-11111", distributor: "MegaSupply", month: 9, year: 2024, quantity: "200" },
      { id: randomUUID(), partNumber: "GHI-11111", distributor: "MegaSupply", month: 10, year: 2024, quantity: "185" },
      { id: randomUUID(), partNumber: "GHI-11111", distributor: "MegaSupply", month: 11, year: 2024, quantity: "195" },
      { id: randomUUID(), partNumber: "GHI-11111", distributor: "MegaSupply", month: 12, year: 2024, quantity: "180" },
      
      // JKL-22222 with strong consistent sales
      { id: randomUUID(), partNumber: "JKL-22222", distributor: "QuickMove Corp", month: 8, year: 2024, quantity: "400" },
      { id: randomUUID(), partNumber: "JKL-22222", distributor: "QuickMove Corp", month: 9, year: 2024, quantity: "420" },
      { id: randomUUID(), partNumber: "JKL-22222", distributor: "QuickMove Corp", month: 10, year: 2024, quantity: "410" },
      { id: randomUUID(), partNumber: "JKL-22222", distributor: "QuickMove Corp", month: 11, year: 2024, quantity: "435" },
      { id: randomUUID(), partNumber: "JKL-22222", distributor: "QuickMove Corp", month: 12, year: 2024, quantity: "445" },
      
      // MNO-33333 with zero sales (should flag as dead inventory)
      // No sales data - indicating this item never sells
      
      // PQR-44444 - new item, no historical data
      // No sales data - new product launch
    ];

    sampleSales.forEach(item => {
      this.actualSalesData.set(item.id, item);
    });
  }

  private createSampleBacklogData() {
    const sampleBacklog: BacklogData[] = [
      // Backlog for DEF-67890 - should flag duplicate demand in forecast
      {
        id: randomUUID(),
        partNumber: "DEF-67890",
        distributor: "GlobalTech",
        quantity: "2000",
        expectedShipDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      },
      // Backlog for JKL-22222 - moderate overlap
      {
        id: randomUUID(),
        partNumber: "JKL-22222",
        distributor: "QuickMove Corp",
        quantity: "500",
        expectedShipDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000)
      },
      // Large backlog for ABC-12345 - should indicate over-forecasting
      {
        id: randomUUID(),
        partNumber: "ABC-12345",
        distributor: "TechDist Inc",
        quantity: "3000",
        expectedShipDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000)
      }
    ];

    sampleBacklog.forEach(item => {
      this.backlogData.set(item.id, item);
    });
  }

  private createSampleShipmentData() {
    const sampleShipments: ShipmentData[] = [
      // Pending shipment for ABC-12345
      {
        id: randomUUID(),
        partNumber: "ABC-12345",
        distributor: "TechDist Inc",
        quantity: "1500",
        shipmentDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        status: "pending"
      },
      // Recent shipment for JKL-22222
      {
        id: randomUUID(),
        partNumber: "JKL-22222",
        distributor: "QuickMove Corp",
        quantity: "800",
        shipmentDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        status: "delivered"
      },
      // Pending shipment that might conflict with forecast
      {
        id: randomUUID(),
        partNumber: "GHI-11111",
        distributor: "MegaSupply",
        quantity: "2000",
        shipmentDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
        status: "shipped"
      }
    ];

    sampleShipments.forEach(item => {
      this.shipmentData.set(item.id, item);
    });
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      role: insertUser.role || "user",
      createdAt: new Date()
    };
    this.users.set(id, user);
    return user;
  }

  // Forecast methods
  async createForecast(insertForecast: InsertForecast): Promise<Forecast> {
    const id = randomUUID();
    const forecast: Forecast = {
      ...insertForecast,
      id,
      uploadedBy: insertForecast.uploadedBy || null,
      uploadedAt: new Date(),
      status: "processing",
      validationResults: null,
      confidenceScore: null,
      issuesCount: 0,
      itemsValidated: 0,
    };
    this.forecasts.set(id, forecast);
    return forecast;
  }

  async getForecast(id: string): Promise<Forecast | undefined> {
    return this.forecasts.get(id);
  }

  async getForecastsByUser(userId: string): Promise<Forecast[]> {
    return Array.from(this.forecasts.values()).filter(
      forecast => forecast.uploadedBy === userId
    );
  }

  async updateForecastStatus(id: string, status: string, results?: any): Promise<void> {
    const forecast = this.forecasts.get(id);
    if (forecast) {
      forecast.status = status;
      if (results) {
        forecast.validationResults = results;
        forecast.confidenceScore = results.confidenceScore;
        forecast.issuesCount = results.issuesCount;
        forecast.itemsValidated = results.itemsValidated;
      }
      this.forecasts.set(id, forecast);
    }
  }

  // Forecast data methods
  async createForecastData(data: InsertForecastData[]): Promise<ForecastData[]> {
    const result: ForecastData[] = [];
    data.forEach(item => {
      const id = randomUUID();
      const forecastData: ForecastData = { 
        ...item, 
        id,
        forecastId: item.forecastId || null,
        month1: item.month1 || null,
        month2: item.month2 || null,
        month3: item.month3 || null,
        month4: item.month4 || null,
        month5: item.month5 || null,
        month6: item.month6 || null,
        month7: item.month7 || null,
        month8: item.month8 || null,
        month9: item.month9 || null,
        month10: item.month10 || null,
        month11: item.month11 || null,
        month12: item.month12 || null,
        month13: item.month13 || null
      };
      this.forecastData.set(id, forecastData);
      result.push(forecastData);
    });
    return result;
  }

  async getForecastData(forecastId: string): Promise<ForecastData[]> {
    return Array.from(this.forecastData.values()).filter(
      data => data.forecastId === forecastId
    );
  }

  // Inventory methods
  async createInventoryData(data: InsertInventoryData[]): Promise<InventoryData[]> {
    const result: InventoryData[] = [];
    data.forEach(item => {
      const id = randomUUID();
      const inventory: InventoryData = { 
        ...item, 
        id,
        lastMovementDate: item.lastMovementDate || null,
        movementVelocity: item.movementVelocity || null,
        dormancyPeriod: item.dormancyPeriod || null,
        classification: item.classification || null
      };
      this.inventoryData.set(id, inventory);
      result.push(inventory);
    });
    return result;
  }

  async getInventoryData(): Promise<InventoryData[]> {
    return Array.from(this.inventoryData.values());
  }

  async getInventoryByPart(partNumber: string): Promise<InventoryData[]> {
    return Array.from(this.inventoryData.values()).filter(
      item => item.partNumber === partNumber
    );
  }

  // Sales data methods
  async getActualSalesData(): Promise<ActualSalesData[]> {
    return Array.from(this.actualSalesData.values());
  }

  async getActualSalesByPart(partNumber: string): Promise<ActualSalesData[]> {
    return Array.from(this.actualSalesData.values()).filter(
      item => item.partNumber === partNumber
    );
  }

  // Backlog methods
  async getBacklogData(): Promise<BacklogData[]> {
    return Array.from(this.backlogData.values());
  }

  async getBacklogByPart(partNumber: string): Promise<BacklogData[]> {
    return Array.from(this.backlogData.values()).filter(
      item => item.partNumber === partNumber
    );
  }

  // Shipment methods
  async getShipmentData(): Promise<ShipmentData[]> {
    return Array.from(this.shipmentData.values());
  }

  async getShipmentByPart(partNumber: string): Promise<ShipmentData[]> {
    return Array.from(this.shipmentData.values()).filter(
      item => item.partNumber === partNumber
    );
  }

  // Validation issues
  async createValidationIssues(issues: InsertValidationIssue[]): Promise<ValidationIssue[]> {
    const result: ValidationIssue[] = [];
    issues.forEach(issue => {
      const id = randomUUID();
      const validationIssue: ValidationIssue = { 
        ...issue, 
        id,
        forecastId: issue.forecastId || null,
        recommendation: issue.recommendation || null,
        isResolved: false
      };
      this.validationIssues.set(id, validationIssue);
      result.push(validationIssue);
    });
    return result;
  }

  async getValidationIssues(forecastId: string): Promise<ValidationIssue[]> {
    return Array.from(this.validationIssues.values()).filter(
      issue => issue.forecastId === forecastId
    );
  }
}

export const storage = new MemStorage();
