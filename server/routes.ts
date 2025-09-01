import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import multer from "multer";
import * as XLSX from "xlsx";
import { storage } from "./storage";
import { insertForecastSchema, insertValidationIssueSchema } from "@shared/schema";
import { z } from "zod";

// Extend Express types
declare module 'express-serve-static-core' {
  interface Request {
    session: {
      user?: { id: string; username: string; role: string };
      destroy: (callback: () => void) => void;
    };
    user?: { id: string; username: string; role: string };
    file?: Express.Multer.File;
  }
}

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  const connectedClients = new Set<WebSocket>();
  
  wss.on('connection', (ws) => {
    connectedClients.add(ws);
    
    ws.on('close', () => {
      connectedClients.delete(ws);
    });
  });

  // Broadcast to all connected clients
  function broadcast(message: any) {
    const data = JSON.stringify(message);
    connectedClients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    });
  }

  // Authentication middleware
  function requireAuth(req: Request, res: Response, next: any) {
    const user = req.session?.user;
    if (!user) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    req.user = user;
    next();
  }

  // Login endpoint
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const { username, password } = req.body;
      const user = await storage.getUserByUsername(username);
      
      if (user && user.password === password) { // In production, use proper password hashing
        if (!req.session) {
          req.session = { user: undefined, destroy: () => {} };
        }
        req.session.user = { id: user.id, username: user.username, role: user.role };
        res.json({ user: { id: user.id, username: user.username, role: user.role } });
      } else {
        res.status(401).json({ message: 'Invalid credentials' });
      }
    } catch (error) {
      res.status(500).json({ message: 'Login failed' });
    }
  });

  // Logout endpoint
  app.post("/api/auth/logout", (req: Request, res: Response) => {
    if (req.session) {
      req.session.destroy(() => {
        res.json({ message: 'Logged out successfully' });
      });
    } else {
      res.json({ message: 'Logged out successfully' });
    }
  });

  // Get current user
  app.get("/api/auth/me", requireAuth, (req: Request, res: Response) => {
    res.json({ user: req.user });
  });

  // Upload forecast file
  app.post("/api/forecasts/upload", requireAuth, upload.single('file'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
      }

      const forecast = await storage.createForecast({
        filename: req.file.originalname,
        uploadedBy: req.user?.id || null
      });

      // Start processing in background
      processForestFile(req.file.buffer, forecast.id, broadcast);

      res.json({ forecastId: forecast.id, message: 'File upload started' });
    } catch (error) {
      res.status(500).json({ message: 'Upload failed' });
    }
  });

  // Get forecast details
  app.get("/api/forecasts/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const forecast = await storage.getForecast(req.params.id);
      if (!forecast) {
        return res.status(404).json({ message: 'Forecast not found' });
      }
      res.json(forecast);
    } catch (error) {
      res.status(500).json({ message: 'Failed to get forecast' });
    }
  });

  // Get validation issues for a forecast
  app.get("/api/forecasts/:id/issues", requireAuth, async (req: Request, res: Response) => {
    try {
      const issues = await storage.getValidationIssues(req.params.id);
      res.json(issues);
    } catch (error) {
      res.status(500).json({ message: 'Failed to get validation issues' });
    }
  });

  // Get inventory analysis
  app.get("/api/inventory/analysis", requireAuth, async (req: Request, res: Response) => {
    try {
      const inventory = await storage.getInventoryData();
      
      const analysis = {
        stagnantItems: {
          "30-60": inventory.filter(item => item.classification === "30-60").length,
          "60-90": inventory.filter(item => item.classification === "60-90").length,
          "90-180": inventory.filter(item => item.classification === "90-180").length,
          "180-365": inventory.filter(item => item.classification === "180-365").length,
          "365+": inventory.filter(item => item.classification === "365+").length,
        },
        totalItems: inventory.length,
        highRiskItems: inventory.filter(item => 
          item.classification === "180-365" || item.classification === "365+"
        )
      };

      res.json(analysis);
    } catch (error) {
      res.status(500).json({ message: 'Failed to get inventory analysis' });
    }
  });

  // Download sample forecast template
  app.get("/api/download/sample-forecast", (req: Request, res: Response) => {
    try {
      const sampleData = [
        // Normal forecast item
        {
          "Part Number": "ABC-12345",
          "Product Family": "Processors",
          "Distributor": "TechDist Inc",
          "Month 1": 800,
          "Month 2": 850,
          "Month 3": 820,
          "Month 4": 900,
          "Month 5": 880,
          "Month 6": 950,
          "Month 7": 920,
          "Month 8": 1000,
          "Month 9": 980,
          "Month 10": 1050,
          "Month 11": 1020,
          "Month 12": 1100,
          "Month 13": 1080
        },
        // Item with stagnant inventory - will trigger validation issue
        {
          "Part Number": "DEF-67890",
          "Product Family": "Memory",
          "Distributor": "GlobalTech",
          "Month 1": 500,
          "Month 2": 600,
          "Month 3": 550,
          "Month 4": 650,
          "Month 5": 620,
          "Month 6": 700,
          "Month 7": 680,
          "Month 8": 750,
          "Month 9": 720,
          "Month 10": 800,
          "Month 11": 780,
          "Month 12": 850,
          "Month 13": 820
        },
        // Item with backlog overlap - will trigger duplicate demand issue
        {
          "Part Number": "GHI-11111",
          "Product Family": "Storage",
          "Distributor": "MegaSupply",
          "Month 1": 200,
          "Month 2": 220,
          "Month 3": 210,
          "Month 4": 240,
          "Month 5": 230,
          "Month 6": 260,
          "Month 7": 250,
          "Month 8": 280,
          "Month 9": 270,
          "Month 10": 300,
          "Month 11": 290,
          "Month 12": 320,
          "Month 13": 310
        },
        // High volatility item - will trigger anomaly detection
        {
          "Part Number": "JKL-22222",
          "Product Family": "Graphics",
          "Distributor": "QuickMove Corp",
          "Month 1": 400,
          "Month 2": 1200,
          "Month 3": 300,
          "Month 4": 1500,
          "Month 5": 200,
          "Month 6": 1800,
          "Month 7": 350,
          "Month 8": 2000,
          "Month 9": 250,
          "Month 10": 1600,
          "Month 11": 400,
          "Month 12": 1900,
          "Month 13": 300
        },
        // New item without historical data
        {
          "Part Number": "PQR-44444",
          "Product Family": "Network",
          "Distributor": "FastTrack Inc",
          "Month 1": 150,
          "Month 2": 180,
          "Month 3": 170,
          "Month 4": 200,
          "Month 5": 190,
          "Month 6": 220,
          "Month 7": 210,
          "Month 8": 240,
          "Month 9": 230,
          "Month 10": 260,
          "Month 11": 250,
          "Month 12": 280,
          "Month 13": 270
        },
        // Dead inventory item (no sales, high stock)
        {
          "Part Number": "MNO-33333",
          "Product Family": "Legacy",
          "Distributor": "SlowTech Ltd",
          "Month 1": 100,
          "Month 2": 120,
          "Month 3": 110,
          "Month 4": 130,
          "Month 5": 125,
          "Month 6": 140,
          "Month 7": 135,
          "Month 8": 150,
          "Month 9": 145,
          "Month 10": 160,
          "Month 11": 155,
          "Month 12": 170,
          "Month 13": 165
        }
      ];

      const worksheet = XLSX.utils.json_to_sheet(sampleData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Forecast");

      const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

      res.setHeader('Content-Disposition', 'attachment; filename=sample-forecast.xlsx');
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.send(buffer);
    } catch (error) {
      res.status(500).json({ message: 'Failed to generate sample file' });
    }
  });

  // Download validation report
  app.get("/api/forecasts/:id/download-report", requireAuth, async (req: Request, res: Response) => {
    try {
      const forecast = await storage.getForecast(req.params.id);
      const issues = await storage.getValidationIssues(req.params.id);
      
      if (!forecast) {
        return res.status(404).json({ message: 'Forecast not found' });
      }

      const reportData = issues.map(issue => ({
        "Part Number": issue.partNumber,
        "Issue Type": issue.issueType,
        "Severity": issue.severity,
        "Description": issue.description,
        "Recommendation": issue.recommendation || ""
      }));

      const worksheet = XLSX.utils.json_to_sheet(reportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Validation Issues");

      const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

      res.setHeader('Content-Disposition', `attachment; filename=validation-report-${forecast.id}.xlsx`);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.send(buffer);
    } catch (error) {
      res.status(500).json({ message: 'Failed to generate report' });
    }
  });

  return httpServer;
}

// Background processing function
async function processForestFile(buffer: Buffer, forecastId: string, broadcast: Function) {
  try {
    // Step 1: Upload and parse
    broadcast({ type: 'processing', step: 'uploading', forecastId });
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate upload time
    
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const jsonData = XLSX.utils.sheet_to_json(worksheet);

    // Step 2: Compare with old forecast data
    broadcast({ type: 'processing', step: 'parsing', forecastId });
    await new Promise(resolve => setTimeout(resolve, 1500));
    const historicalIssues = await performHistoricalComparison(jsonData, forecastId);

    // Step 3: Compare with Disti Inventory
    broadcast({ type: 'processing', step: 'validating_structure', forecastId });
    await new Promise(resolve => setTimeout(resolve, 2000));
    const inventoryIssues = await performInventoryAnalysis(jsonData, forecastId);

    // Step 4: Compare with POSC Data
    broadcast({ type: 'processing', step: 'historical_comparison', forecastId });
    await new Promise(resolve => setTimeout(resolve, 1500));
    const poscIssues = await performPOSCComparison(jsonData, forecastId);

    // Step 5: Compare with Shipment Data
    broadcast({ type: 'processing', step: 'inventory_analysis', forecastId });
    await new Promise(resolve => setTimeout(resolve, 1500));
    const shipmentIssues = await performShipmentAnalysis(jsonData, forecastId);

    // Step 6: Compare with Backlog Data
    broadcast({ type: 'processing', step: 'anomaly_detection', forecastId });
    await new Promise(resolve => setTimeout(resolve, 1500));
    const backlogIssues = await performBacklogAnalysis(jsonData, forecastId);

    // Step 7: Finalize results
    broadcast({ type: 'processing', step: 'finalizing', forecastId });
    await new Promise(resolve => setTimeout(resolve, 1000));
    const structuralIssues = await validateStructure(jsonData);
    const anomalyIssues = await performAnomalyDetection(jsonData, forecastId);

    // Combine all issues
    const allIssues = [
      ...structuralIssues, 
      ...historicalIssues, 
      ...inventoryIssues, 
      ...poscIssues, 
      ...shipmentIssues, 
      ...backlogIssues, 
      ...anomalyIssues
    ];
    
    // Save issues to storage
    await storage.createValidationIssues(allIssues);

    // Calculate confidence score
    const confidenceScore = calculateConfidenceScore(allIssues);

    // Update forecast with results
    const validationResults = {
      confidenceScore,
      issuesCount: allIssues.length,
      itemsValidated: jsonData.length,
      completedAt: new Date()
    };

    await storage.updateForecastStatus(forecastId, 'completed', validationResults);

    broadcast({ 
      type: 'processing_complete', 
      forecastId,
      results: validationResults
    });

  } catch (error) {
    await storage.updateForecastStatus(forecastId, 'failed');
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    broadcast({ type: 'processing_error', forecastId, error: errorMessage });
  }
}

// Validation functions
async function validateStructure(data: any[]) {
  const issues = [];
  const requiredColumns = ['Part Number', 'Product Family', 'Distributor'];
  
  if (data.length === 0) {
    issues.push({
      partNumber: 'N/A',
      issueType: 'Structural',
      severity: 'high',
      description: 'No data found in uploaded file',
      recommendation: 'Ensure file contains forecast data'
    });
  }

  // Check for missing columns
  const firstRow = data[0] || {};
  const missingColumns = requiredColumns.filter(col => !(col in firstRow));
  
  if (missingColumns.length > 0) {
    issues.push({
      partNumber: 'N/A',
      issueType: 'Structural',
      severity: 'high',
      description: `Missing required columns: ${missingColumns.join(', ')}`,
      recommendation: 'Add missing columns to forecast file'
    });
  }

  return issues;
}

async function performHistoricalComparison(data: any[], forecastId: string) {
  const issues = [];
  
  for (const row of data) {
    const partNumber = row['Part Number'];
    if (!partNumber) continue;

    const actualSales = await storage.getActualSalesByPart(partNumber);
    
    if (actualSales.length === 0) {
      issues.push({
        forecastId,
        partNumber,
        issueType: 'New Item',
        severity: 'info',
        description: 'No historical sales data available for validation',
        recommendation: 'Monitor closely as this is a new item forecast'
      });
    } else {
      // Check for unrealistic growth
      const avgSales = actualSales.reduce((sum, sale) => sum + parseFloat(sale.quantity), 0) / actualSales.length;
      const forecastMonth1 = parseFloat(row['Month 1'] || '0');
      
      if (forecastMonth1 > avgSales * 3) {
        issues.push({
          forecastId,
          partNumber,
          issueType: 'Unrealistic Growth',
          severity: 'high',
          description: `Forecast shows ${Math.round((forecastMonth1 / avgSales - 1) * 100)}% increase over historical average`,
          recommendation: 'Review forecast assumptions and validate demand drivers'
        });
      }
    }
  }

  return issues;
}

async function performInventoryAnalysis(data: any[], forecastId: string) {
  const issues = [];
  
  for (const row of data) {
    const partNumber = row['Part Number'];
    if (!partNumber) continue;

    const inventory = await storage.getInventoryByPart(partNumber);
    
    for (const inv of inventory) {
      if ((inv.dormancyPeriod || 0) > 90 && parseFloat(row['Month 1'] || '0') > 0) {
        issues.push({
          forecastId,
          partNumber,
          issueType: 'Stagnant Inventory',
          severity: (inv.dormancyPeriod || 0) > 180 ? 'high' : 'medium',
          description: `Item has ${inv.dormancyPeriod || 0} days without movement but forecast demand exists`,
          recommendation: `Reduce forecast by 30% - ${Math.round(parseFloat(inv.stockLevel) / (parseFloat(row['Month 1'] || '1')))} months stock available`
        });
      }

      // Check for backlog duplication
      const backlog = await storage.getBacklogByPart(partNumber);
      if (backlog.length > 0 && parseFloat(row['Month 1'] || '0') > 0) {
        issues.push({
          forecastId,
          partNumber,
          issueType: 'Duplicate Demand',
          severity: 'medium',
          description: 'Item already exists in backlog pipeline',
          recommendation: 'Verify if additional forecast demand is needed beyond backlog'
        });
      }
    }
  }

  return issues;
}

async function performAnomalyDetection(data: any[], forecastId: string) {
  const issues = [];
  
  for (const row of data) {
    const partNumber = row['Part Number'];
    if (!partNumber) continue;

    // Check for extreme month-to-month variations
    const months = [];
    for (let i = 1; i <= 13; i++) {
      const value = parseFloat(row[`Month ${i}`] || '0');
      months.push(value);
    }

    // Calculate coefficient of variation
    const mean = months.reduce((sum, val) => sum + val, 0) / months.length;
    const variance = months.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / months.length;
    const stdDev = Math.sqrt(variance);
    const cv = stdDev / mean;

    if (cv > 1.5) { // High variability
      issues.push({
        forecastId,
        partNumber,
        issueType: 'High Volatility',
        severity: 'medium',
        description: 'Forecast shows high month-to-month variability',
        recommendation: 'Review forecast smoothing and demand planning methodology'
      });
    }

    // Check for sudden spikes
    for (let i = 1; i < months.length; i++) {
      if (months[i-1] > 0 && months[i] / months[i-1] > 3) {
        issues.push({
          forecastId,
          partNumber,
          issueType: 'Sudden Spike',
          severity: 'high',
          description: `${Math.round((months[i] / months[i-1] - 1) * 100)}% increase detected in Month ${i+1}`,
          recommendation: 'Validate demand drivers for this spike'
        });
        break;
      }
    }
  }

  return issues;
}

// Additional validation functions
async function performPOSCComparison(data: any[], forecastId: string) {
  const issues = [];
  
  for (const row of data) {
    const partNumber = row['Part Number'];
    if (!partNumber) continue;

    const actualSales = await storage.getActualSalesByPart(partNumber);
    const forecastMonth1 = parseFloat(row['Month 1'] || '0');
    
    if (actualSales.length > 0) {
      const recentSales = actualSales.filter(sale => sale.year === 2024 && sale.month >= 10);
      const avgRecentSales = recentSales.reduce((sum, sale) => sum + parseFloat(sale.quantity), 0) / Math.max(recentSales.length, 1);
      
      if (forecastMonth1 > avgRecentSales * 1.4) {
        issues.push({
          forecastId,
          partNumber,
          issueType: 'Forecast vs POSC Mismatch',
          severity: 'high',
          description: `Forecast ${Math.round((forecastMonth1 / avgRecentSales - 1) * 100)}% above recent POSC sales`,
          recommendation: 'Align forecast with actual sales trends from POSC data'
        });
      }
    }
  }

  return issues;
}

async function performShipmentAnalysis(data: any[], forecastId: string) {
  const issues = [];
  
  for (const row of data) {
    const partNumber = row['Part Number'];
    if (!partNumber) continue;

    const shipments = await storage.getShipmentByPart(partNumber);
    const pendingShipments = shipments.filter(ship => ship.status === 'pending' || ship.status === 'shipped');
    
    if (pendingShipments.length > 0) {
      const totalPendingQty = pendingShipments.reduce((sum, ship) => sum + parseFloat(ship.quantity), 0);
      const forecastMonth1 = parseFloat(row['Month 1'] || '0');
      
      if (totalPendingQty > forecastMonth1 * 0.5) {
        issues.push({
          forecastId,
          partNumber,
          issueType: 'Shipment Pipeline Overlap',
          severity: 'medium',
          description: `${totalPendingQty} units pending shipment may overlap with ${forecastMonth1} forecasted demand`,
          recommendation: 'Review timing of pending shipments vs forecast demand'
        });
      }
    }
  }

  return issues;
}

async function performBacklogAnalysis(data: any[], forecastId: string) {
  const issues = [];
  
  for (const row of data) {
    const partNumber = row['Part Number'];
    if (!partNumber) continue;

    const backlog = await storage.getBacklogByPart(partNumber);
    const forecastMonth1 = parseFloat(row['Month 1'] || '0');
    
    if (backlog.length > 0) {
      const totalBacklogQty = backlog.reduce((sum, back) => sum + parseFloat(back.quantity), 0);
      
      if (totalBacklogQty >= forecastMonth1) {
        issues.push({
          forecastId,
          partNumber,
          issueType: 'Backlog Covers Demand',
          severity: 'high',
          description: `Current backlog (${totalBacklogQty}) already covers forecasted demand (${forecastMonth1})`,
          recommendation: 'Reduce forecast or review backlog execution timeline'
        });
      } else if (totalBacklogQty > forecastMonth1 * 0.3) {
        issues.push({
          forecastId,
          partNumber,
          issueType: 'Duplicate Demand Risk',
          severity: 'medium',
          description: `Significant backlog (${totalBacklogQty}) may duplicate forecasted demand`,
          recommendation: 'Coordinate between backlog execution and new forecast demand'
        });
      }
    }
  }

  return issues;
}

function calculateConfidenceScore(issues: any[]) {
  const totalIssues = issues.length;
  const highSeverityIssues = issues.filter(i => i.severity === 'high').length;
  const mediumSeverityIssues = issues.filter(i => i.severity === 'medium').length;
  
  // Base score starts at 100
  let score = 100;
  
  // Deduct points based on severity
  score -= highSeverityIssues * 15;
  score -= mediumSeverityIssues * 5;
  score -= (totalIssues - highSeverityIssues - mediumSeverityIssues) * 1;
  
  return Math.max(0, Math.min(100, score));
}
