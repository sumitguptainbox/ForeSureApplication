# Overview

ForeSure is a sophisticated forecasting validation platform that helps businesses validate, analyze, and improve their demand forecasts. The application combines AI-powered anomaly detection with comprehensive inventory analysis to provide confidence scores and actionable insights for forecasting accuracy. Built as a full-stack web application, it processes Excel/CSV forecast uploads, validates data against historical patterns, and provides real-time feedback through an intuitive dashboard interface.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client is built with React and TypeScript, leveraging modern UI patterns and real-time capabilities:

- **Component Library**: Utilizes shadcn/ui components built on Radix UI primitives for consistent, accessible design
- **State Management**: TanStack Query for server state management and caching, with React hooks for local state
- **Styling**: Tailwind CSS with CSS variables for theming, supporting both light and dark modes
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Updates**: WebSocket integration for live processing status updates
- **Charts**: Recharts for data visualization and forecast comparisons

## Backend Architecture
The server follows a RESTful API design with WebSocket support for real-time features:

- **Framework**: Express.js with TypeScript for type safety
- **API Design**: REST endpoints for CRUD operations with structured error handling
- **File Processing**: Multer for file uploads with support for Excel (.xlsx, .xls) and CSV formats
- **Real-time Communication**: WebSocket server for broadcasting processing updates to connected clients
- **Middleware**: Custom logging, authentication, and error handling middleware

## Data Storage Solutions
The application uses a PostgreSQL database with Drizzle ORM for type-safe database operations:

- **Database**: PostgreSQL for relational data storage
- **ORM**: Drizzle ORM with schema-first approach using drizzle-zod for validation
- **Connection**: Neon serverless PostgreSQL for cloud-native deployment
- **Migration**: Drizzle Kit for database schema management and migrations
- **Session Storage**: PostgreSQL-based session storage using connect-pg-simple

## Data Models
Key entities include:
- **Users**: Authentication and role management
- **Forecasts**: Upload metadata and validation results
- **ForecastData**: Monthly forecast values by part/distributor
- **InventoryData**: Current inventory levels and movement history
- **ActualSalesData**: Historical sales for comparison
- **BacklogData**: Outstanding orders and commitments
- **ValidationIssues**: Detailed anomaly detection results

## Authentication and Authorization
Session-based authentication system:
- **Session Management**: Server-side sessions stored in PostgreSQL
- **User Roles**: Role-based access control (user/admin)
- **Route Protection**: Middleware-based authentication checks
- **Login Flow**: Username/password authentication with session persistence

## Processing Pipeline
Multi-stage validation and analysis workflow:
1. **File Upload**: Excel/CSV parsing with structure validation
2. **Data Validation**: Schema validation using Zod
3. **Historical Comparison**: Analysis against past sales data
4. **Inventory Analysis**: Dormancy categorization and movement patterns
5. **Anomaly Detection**: AI-powered outlier identification
6. **Confidence Scoring**: Calculated based on validation results

The processing pipeline provides real-time updates via WebSocket, allowing users to track progress through each validation stage.

# External Dependencies

## Database Services
- **Neon Serverless PostgreSQL**: Cloud-native PostgreSQL database with automatic scaling
- **Drizzle ORM**: Type-safe database toolkit with schema management

## UI and Styling
- **shadcn/ui**: Modern React component library built on Radix UI
- **Radix UI**: Headless UI primitives for accessibility and flexibility  
- **Tailwind CSS**: Utility-first CSS framework for responsive design
- **Lucide React**: Icon library for consistent iconography

## Data Processing
- **XLSX**: Excel file parsing and manipulation
- **Multer**: File upload handling middleware
- **Recharts**: Chart library for data visualization

## Development Tools
- **Vite**: Fast build tool and development server
- **TypeScript**: Type safety across the entire application
- **TanStack Query**: Server state management and caching
- **Wouter**: Lightweight routing library
- **date-fns**: Date manipulation utilities

## Deployment and Development
- **Replit**: Development environment with integrated deployment
- **WebSocket**: Real-time communication protocol
- **Express Session**: Session management middleware

The application is designed for cloud deployment with serverless PostgreSQL, ensuring scalability and reliability for enterprise forecasting workflows.