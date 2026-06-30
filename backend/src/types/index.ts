// Define enums to match Prisma schema
export enum UserRoleEnum {
  superadmin = 'superadmin',
  admin = 'admin',
  student = 'student',
  faculty = 'faculty',
  staff = 'staff',
  parent = 'parent',
}

export enum CardStatusEnum {
  active = 'active',
  inactive = 'inactive',
}

export enum ReissueReasonEnum {
  lost = 'lost',
  damaged = 'damaged',
  stolen = 'stolen',
  defective = 'defective',
  other = 'other',
}

export enum ReissueRequestStatusEnum {
  pending = 'pending',
  approved = 'approved',
  rejected = 'rejected',
  completed = 'completed',
}

// Keep existing types for compatibility
export enum UserRole {
  SUPER_ADMIN = 'superadmin',
  ADMIN = 'admin',
  STUDENT = 'student',
  FACULTY = 'faculty',
  STAFF = 'staff',
  PARENT = 'parent',
}

export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

export enum DepartmentType {
  ADMISSION = 'ADMISSION',
  REGISTRAR = 'REGISTRAR',
  HR_TEACHING = 'HR_TEACHING',
  HR_NON_TEACHING = 'HR_NON_TEACHING',
}

// Department permission interfaces
export interface DepartmentPermissions {
  [key: string]: boolean;
}

export interface UserDepartmentAssignment {
  id: string;
  userId: string;
  department: DepartmentType;
  permissions: DepartmentPermissions;
  isActive: boolean;
  assignedBy?: string;
  assignedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export enum CardHolderType {
  STUDENT = 'STUDENT',
  FACULTY = 'FACULTY',
  STAFF = 'STAFF',
}

export enum CardColor {
  BLUE = 'BLUE',
  ORANGE = 'ORANGE',
  PURPLE = 'PURPLE',
}

export enum ReissueReason {
  BROKEN = 'BROKEN',
  LOST = 'LOST',
  FADED = 'FADED',
  INFO_UPDATE = 'INFO_UPDATE',
  DESIGNATION_CHANGE = 'DESIGNATION_CHANGE',
  VALIDITY_EXPIRED = 'VALIDITY_EXPIRED',
}

export enum RequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  READY_FOR_COLLECTION = 'READY_FOR_COLLECTION',
  COMPLETED = 'COMPLETED',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

export enum PaymentMethod {
  RAZORPAY = 'RAZORPAY',
  CASH = 'CASH',
  FREE = 'FREE',
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T = any> extends ApiResponse<T> {
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Authentication Types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  token: string;
  refreshToken: string;
  user: UserProfile;
}

export interface UserProfile {
  id: string;
  uid: string;
  email: string;
  name: string;
  phone?: string;
  profilePhoto?: string;
  role: UserRole;
  status: UserStatus;
  departmentId?: string;
  permissions?: any;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// Card Types
export interface CardTemplate {
  universityName: string;
  universityLogo: string;
  cardColor: CardColor;
  holderPhoto: string;
  holderName: string;
  holderType: CardHolderType;
  cardNumber: string;
  validFrom: Date;
  validTo: Date;
  department?: string;
  course?: string;
  designation?: string;
}

// Face alignment types
export interface FaceAlignment {
  isAligned: boolean;
  confidence: number;
  landmarks?: {
    leftEye: { x: number; y: number };
    rightEye: { x: number; y: number };
    nose: { x: number; y: number };
    mouth: { x: number; y: number };
  };
}

export interface PhotoCaptureStatus {
  status: 'red' | 'yellow' | 'green';
  message: string;
  confidence: number;
}

// Analytics Types
export interface DashboardStats {
  totalCards: number;
  pendingApprovals: number;
  reissueRequests: number;
  activeUsers: number;
}

export interface CardStats {
  issued: number;
  pending: number;
  expired: number;
  reissued: number;
}

export interface RevenueStats {
  totalRevenue: number;
  monthlyRevenue: number;
  reissueRevenue: number;
}

// Validation Types
export interface ValidationError {
  field: string;
  message: string;
}

// File Upload Types
export interface FileUploadResponse {
  success: boolean;
  url?: string;
  fileName?: string;
  error?: string;
}

// Search and Filter Types
export interface SearchFilters {
  query?: string;
  role?: UserRole;
  department?: string;
  status?: UserStatus | RequestStatus;
  dateFrom?: Date;
  dateTo?: Date;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// Audit Log Types
export interface AuditLogEntry {
  id: string;
  userId: string;
  action: string;
  entityType: string;
  entityId?: string;
  oldData?: any;
  newData?: any;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Date;
  user?: {
    name: string;
    email: string;
    role: UserRole;
  };
}