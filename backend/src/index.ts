import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import os from 'os';
import https from 'https';
import fs from 'fs';
import path from 'path';
// Removed swagger imports since packages were removed

// Get LAN IP address
function getLanIp(): string {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

// Import middleware
import { errorHandler } from './middlewares/errorHandler';
import { requestLogger } from './middlewares/requestLogger';
import { auditLogger, requestIdMiddleware } from './middlewares/auditLogger';

// Import routes
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import cardHolderRoutes from './routes/cardHolders';
// import cardRoutes from './routes/cards'; // Temporarily disabled due to schema changes
import departmentRoutes from './routes/departments';
// import reissueRoutes from './routes/reissue'; // Temporarily disabled due to schema changes
import analyticsRoutes from './routes/analytics';
import systemRoutes from './routes/system';
import userManagementRoutes from './routes/userManagement';
import departmentManagementRoutes from './routes/departmentManagement';
import studentRoutes from './routes/students';
import studentApprovalRoutes from './routes/studentApprovals';
import registrarApprovalRoutes from './routes/registrarApprovals';
import facultyRoutes from './routes/faculty';
import facultyApprovalRoutes from './routes/facultyApprovals';
import staffRoutes from './routes/staff';
import staffApprovalRoutes from './routes/staffApprovals';
import parentRoutes from './routes/parents';
import hierarchyManagementRoutes from './routes/hierarchyManagement';
import debugRoutes from './routes/debug';
import userPermissionRoutes from './routes/userPermissions';
import cardManagementRoutes from './routes/cardManagement';
import publicRoutes from './routes/public';
import auditRoutes from './routes/audit';

// Load environment variables
dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || '5000', 10);

// Trust proxy - enables req.ip to return the real client IP
// This is essential for accurate audit logging
app.set('trust proxy', true);

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
    },
  },
}));

// CORS configuration - Allow all origins in development for network access
const isDevelopment = process.env.NODE_ENV !== 'production';
const corsOrigins = process.env.CORS_ORIGIN 
  ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
  : ['http://localhost:3000', 'http://localhost:3001'];

app.use(cors({
  origin: isDevelopment ? true : corsOrigins, // Allow all origins in dev mode
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Cache-Control'],
}));

// Rate limiting - DISABLED for development to prevent authentication issues
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000'), // 1 minute
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000'), // Much higher limit
  message: {
    error: 'Too many requests from this IP, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting in development completely
    return true; // Always skip in development
  },
});
app.use('/api', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static file serving for uploaded images
app.use('/uploads', express.static('uploads'));

// Request ID middleware - adds unique ID to every request for correlation
app.use(requestIdMiddleware);

// Custom middleware
app.use(requestLogger);

// Audit logging middleware - logs all state-changing operations
// Enable in all environments for comprehensive audit trail
const enableAuditLogging = process.env.DISABLE_AUDIT_LOGGING !== 'true';
if (enableAuditLogging) {
  app.use(auditLogger);
}

// API Documentation removed for now (swagger packages removed)
// TODO: Add API documentation back when swagger packages are properly installed

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    service: 'RFID Card Management API',
    version: '1.0.0',
  });
});

// Favicon route to prevent 404s
app.get('/favicon.ico', (req, res) => {
  res.status(204).end();
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/card-holders', cardHolderRoutes);
// app.use('/api/cards', cardRoutes); // Temporarily disabled due to schema changes
app.use('/api/departments', departmentRoutes);
// app.use('/api/reissue', reissueRoutes); // Temporarily disabled due to schema changes
app.use('/api/analytics', analyticsRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/user-management', userManagementRoutes);
app.use('/api/department-management', departmentManagementRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/student-approvals', studentApprovalRoutes);
app.use('/api/registrar-approvals', registrarApprovalRoutes);
app.use('/api/faculty', facultyRoutes);
app.use('/api/faculty-approvals', facultyApprovalRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/staff-approvals', staffApprovalRoutes);
app.use('/api/parents', parentRoutes);
app.use('/api/hierarchy', hierarchyManagementRoutes);
app.use('/api/debug', debugRoutes);
app.use('/api/user-permissions', userPermissionRoutes);
app.use('/api/card-management', cardManagementRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/audit', auditRoutes);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    message: `Cannot ${req.method} ${req.originalUrl}`,
  });
});

// Error handling middleware (must be last)
app.use(errorHandler);

// Start server on all interfaces
const HOST = '0.0.0.0';
const networkIp = getLanIp();

// HTTPS Configuration with proper SSL certificates
if (process.env.NODE_ENV === 'development') {
  const httpsOptions = {
    key: fs.readFileSync(path.join(__dirname, '../../certificates/key.pem')),
    cert: fs.readFileSync(path.join(__dirname, '../../certificates/cert.pem')),
  };

  const httpsServer = https.createServer(httpsOptions, app);
  
  httpsServer.listen(PORT, HOST, () => {
    console.log(`🚀 HTTPS Server is running on port ${PORT}`);
    console.log(`💻 Local:   https://localhost:${PORT}/health`);
    console.log(`🌐 Network: https://${networkIp}:${PORT}/health`);
    console.log(`📱 API URL: https://${networkIp}:${PORT}/api`);
    console.log(`🔑 Superadmin Login: UID=${process.env.SUPERADMIN_UID} / Password=${process.env.SUPERADMIN_PASSWORD}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔒 HTTPS enabled for camera access`);
  });
} else {
  app.listen(PORT, HOST, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
    console.log(`💻 Local:   http://localhost:${PORT}/health`);
    console.log(`🌐 Network: http://${networkIp}:${PORT}/health`);
    console.log(`📱 API URL: http://${networkIp}:${PORT}/api`);
    console.log(`🔑 Superadmin Login: UID=${process.env.SUPERADMIN_UID} / Password=${process.env.SUPERADMIN_PASSWORD}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

export default app;