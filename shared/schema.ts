import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("user"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const forecasts = pgTable("forecasts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  filename: text("filename").notNull(),
  uploadedBy: varchar("uploaded_by").references(() => users.id),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
  status: text("status").notNull().default("processing"), // processing, completed, failed
  validationResults: jsonb("validation_results"),
  confidenceScore: decimal("confidence_score", { precision: 5, scale: 2 }),
  issuesCount: integer("issues_count").default(0),
  itemsValidated: integer("items_validated").default(0),
});

export const forecastData = pgTable("forecast_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  forecastId: varchar("forecast_id").references(() => forecasts.id),
  partNumber: text("part_number").notNull(),
  productFamily: text("product_family").notNull(),
  distributor: text("distributor").notNull(),
  month1: decimal("month1", { precision: 12, scale: 2 }).default("0"),
  month2: decimal("month2", { precision: 12, scale: 2 }).default("0"),
  month3: decimal("month3", { precision: 12, scale: 2 }).default("0"),
  month4: decimal("month4", { precision: 12, scale: 2 }).default("0"),
  month5: decimal("month5", { precision: 12, scale: 2 }).default("0"),
  month6: decimal("month6", { precision: 12, scale: 2 }).default("0"),
  month7: decimal("month7", { precision: 12, scale: 2 }).default("0"),
  month8: decimal("month8", { precision: 12, scale: 2 }).default("0"),
  month9: decimal("month9", { precision: 12, scale: 2 }).default("0"),
  month10: decimal("month10", { precision: 12, scale: 2 }).default("0"),
  month11: decimal("month11", { precision: 12, scale: 2 }).default("0"),
  month12: decimal("month12", { precision: 12, scale: 2 }).default("0"),
  month13: decimal("month13", { precision: 12, scale: 2 }).default("0"),
});

export const inventoryData = pgTable("inventory_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  partNumber: text("part_number").notNull(),
  distributor: text("distributor").notNull(),
  stockLevel: decimal("stock_level", { precision: 12, scale: 2 }).notNull(),
  lastMovementDate: timestamp("last_movement_date"),
  movementVelocity: decimal("movement_velocity", { precision: 8, scale: 4 }).default("0"),
  dormancyPeriod: integer("dormancy_period").default(0), // days since last movement
  classification: text("classification"), // 30-60, 60-90, 90-180, 180-365, 365+
});

export const actualSalesData = pgTable("actual_sales_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  partNumber: text("part_number").notNull(),
  distributor: text("distributor").notNull(),
  month: integer("month").notNull(),
  year: integer("year").notNull(),
  quantity: decimal("quantity", { precision: 12, scale: 2 }).notNull(),
});

export const backlogData = pgTable("backlog_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  partNumber: text("part_number").notNull(),
  distributor: text("distributor").notNull(),
  quantity: decimal("quantity", { precision: 12, scale: 2 }).notNull(),
  expectedShipDate: timestamp("expected_ship_date"),
});

export const shipmentData = pgTable("shipment_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  partNumber: text("part_number").notNull(),
  distributor: text("distributor").notNull(),
  quantity: decimal("quantity", { precision: 12, scale: 2 }).notNull(),
  shipmentDate: timestamp("shipment_date"),
  status: text("status").notNull(), // pending, shipped, delivered
});

export const validationIssues = pgTable("validation_issues", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  forecastId: varchar("forecast_id").references(() => forecasts.id),
  partNumber: text("part_number").notNull(),
  issueType: text("issue_type").notNull(),
  severity: text("severity").notNull(), // high, medium, low, info
  description: text("description").notNull(),
  recommendation: text("recommendation"),
  isResolved: boolean("is_resolved").default(false),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  role: true,
});

export const insertForecastSchema = createInsertSchema(forecasts).pick({
  filename: true,
  uploadedBy: true,
});

export const insertForecastDataSchema = createInsertSchema(forecastData).omit({
  id: true,
});

export const insertInventoryDataSchema = createInsertSchema(inventoryData).omit({
  id: true,
});

export const insertValidationIssueSchema = createInsertSchema(validationIssues).omit({
  id: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertForecast = z.infer<typeof insertForecastSchema>;
export type Forecast = typeof forecasts.$inferSelect;
export type InsertForecastData = z.infer<typeof insertForecastDataSchema>;
export type ForecastData = typeof forecastData.$inferSelect;
export type InsertInventoryData = z.infer<typeof insertInventoryDataSchema>;
export type InventoryData = typeof inventoryData.$inferSelect;
export type ActualSalesData = typeof actualSalesData.$inferSelect;
export type BacklogData = typeof backlogData.$inferSelect;
export type ShipmentData = typeof shipmentData.$inferSelect;
export type InsertValidationIssue = z.infer<typeof insertValidationIssueSchema>;
export type ValidationIssue = typeof validationIssues.$inferSelect;
