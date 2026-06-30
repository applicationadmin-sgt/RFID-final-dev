// User and Authentication Types
export enum UserRole {
  SUPER_ADMIN = 'superadmin',
  ADMIN = 'admin',
  STUDENT = 'student',
  FACULTY = 'faculty',
  STAFF = 'staff',
  PARENT = 'parent',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
}

export enum DepartmentType {
  ADMISSION = 'ADMISSION',
  REGISTRAR = 'REGISTRAR',
  HR_TEACHING = 'HR_TEACHING',
  HR_NON_TEACHING = 'HR_NON_TEACHING',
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

export interface User {
  id: string;
  uid: string;
  email: string;
  name?: string; // Keep for backward compatibility
  firstName?: string; // From backend
  lastName?: string; // From backend
  displayName?: string; // From backend
  phone?: string;
  profilePhoto?: string;
  avatar?: string; // User selected avatar
  role: UserRole;
  status?: UserStatus;
  isActive?: boolean; // From backend
  departmentId?: string;
  department?: string; // From backend (string format)
  permissions?: any;
  lastLogin?: string;
  createdAt?: string;
  updatedAt?: string;
  cardHolder?: CardHolder;
}

export interface Department {
  id: string;
  type: DepartmentType;
  name: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CardHolder {
  id: string;
  userId: string;
  regNo?: string;
  empId?: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  type: CardHolderType;
  departmentId: string;
  course?: string;
  batch?: string;
  designation?: string;
  validFrom: string;
  validTo: string;
  isActive: boolean;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  user?: User;
  department?: Department;
  cards?: Card[];
}

export interface Card {
  id: string;
  cardHolderId: string;
  cardNumber: string;
  rfidId: string;
  photoUrl: string;
  colorCode: CardColor;
  template?: any;
  isActive: boolean;
  issuedAt: string;
  expiresAt: string;
  printedAt?: string;
  collectedAt?: string;
  createdAt: string;
  updatedAt: string;
  cardHolder?: CardHolder;
}

export interface ReissueRequest {
  id: string;
  cardHolderId: string;
  originalCardId?: string;
  reason: ReissueReason;
  description?: string;
  proofDocuments: string[];
  isPaid: boolean;
  amount?: number;
  paymentId?: string;
  status: RequestStatus;
  approvedById?: string;
  approvedAt?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
  cardHolder?: CardHolder;
  originalCard?: Card;
  approvedBy?: User;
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
  login: string; // Can be email or UID
  password: string;
}

export interface LoginResponse {
  success: boolean;
  token: string;
  refreshToken: string;
  user: User;
}

// Dashboard Types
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

// Face Alignment Types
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

// Form Types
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

// Component Props Types
export interface DashboardCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color?: 'primary' | 'student' | 'faculty' | 'staff';
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

export interface WebcamCaptureProps {
  onCapture: (imageData: string) => void;
  onAlignmentChange: (status: PhotoCaptureStatus) => void;
  isCapturing?: boolean;
}

export interface CardTemplateProps {
  cardData: CardHolder;
  photoUrl: string;
  isPreview?: boolean;
}

// Navigation Types
export interface NavItem {
  title: string;
  href: string;
  icon: React.ReactNode;
  permission?: string;
  roles?: UserRole[];
}

export interface SidebarProps {
  user: User;
  isOpen: boolean;
  onToggle: () => void;
}

// Table Types
export interface TableColumn<T = any> {
  key: keyof T | string;
  title: string;
  sortable?: boolean;
  render?: (value: any, record: T) => React.ReactNode;
  width?: string;
}

export interface TableProps<T = any> {
  data: T[];
  columns: TableColumn<T>[];
  loading?: boolean;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    onLimitChange: (limit: number) => void;
  };
  onSort?: (key: string, order: 'asc' | 'desc') => void;
}

// Modal Types
export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

// Toast Types
export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  duration?: number;
}