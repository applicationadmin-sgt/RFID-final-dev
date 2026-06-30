import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';

// Extend Window interface for TypeScript
declare global {
  interface Window {
    __BACKEND_URL__?: string;
  }
}

// CRITICAL: Get backend URL based on current browser location
// This MUST be a standalone function to ensure it's evaluated fresh every time
function getBackendUrl(): string {
  // Priority 1: Use global variable set by config.js (loaded in <head>)
  if (typeof window !== 'undefined' && window.__BACKEND_URL__) {
    console.log(`[API Client] Using global backend URL: ${window.__BACKEND_URL__}`);
    return window.__BACKEND_URL__;
  }
  
  // Priority 2: If explicitly set via env var, use it
  if (process.env.NEXT_PUBLIC_API_URL) {
    console.log(`[API Client] Using env backend URL: ${process.env.NEXT_PUBLIC_API_URL}`);
    return process.env.NEXT_PUBLIC_API_URL;
  }
  
  // Priority 3: Detect from current browser location
  if (typeof window !== 'undefined') {
    const protocol = window.location.protocol;
    const host = window.location.hostname; // Will be 10.20.59.21 on network devices
    const port = 5000;
    const url = `${protocol}//${host}:${port}/api`;
    console.log(`[API Client] Dynamically detected backend URL: ${url}`);
    return url;
  }
  
  // Fallback for SSR - will be overwritten by interceptor in browser
  console.log(`[API Client] Using SSR fallback: http://localhost:5000/api`);
  return 'http://localhost:5000/api';
}

class ApiClient {
  private client: AxiosInstance;
  private isRefreshing = false;
  private failedQueue: Array<{
    resolve: (value: any) => void;
    reject: (error: any) => void;
  }> = [];

  constructor() {
    // Use dynamic URL from the start - NOT hardcoded localhost
    const initialUrl = getBackendUrl();
    console.log(`[API Client] Initializing with baseURL: ${initialUrl}`);
    
    this.client = axios.create({
      baseURL: initialUrl,
      timeout: 10000
      // Do NOT set Content-Type globally; let browser set it for FormData
    });

    // Request interceptor to dynamically set baseURL and add auth token
    this.client.interceptors.request.use(
      (config) => {
        // Dynamically update baseURL on every request using standalone function
        config.baseURL = getBackendUrl();
        const token = this.getToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle errors
    this.client.interceptors.response.use(
      (response: AxiosResponse) => {
        return response;
      },
      async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest._retry) {
          if (this.isRefreshing) {
            // If already refreshing, queue the request
            return new Promise((resolve, reject) => {
              this.failedQueue.push({ resolve, reject });
            }).then((token) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              return this.client(originalRequest);
            }).catch((err) => {
              return Promise.reject(err);
            });
          }

          originalRequest._retry = true;
          this.isRefreshing = true;

          try {
            await this.refreshToken();
            const token = this.getToken();
            
            if (token) {
              // Process failed queue
              this.processQueue(null, token);
              originalRequest.headers.Authorization = `Bearer ${token}`;
              return this.client(originalRequest);
            } else {
              throw new Error('No token after refresh');
            }
          } catch (refreshError) {
            this.processQueue(refreshError, null);
            this.clearTokens();
            window.location.href = '/';
            return Promise.reject(refreshError);
          } finally {
            this.isRefreshing = false;
          }
        }

        return Promise.reject(error);
      }
    );
  }

  private processQueue(error: any, token: string | null = null) {
    this.failedQueue.forEach(({ resolve, reject }) => {
      if (error) {
        reject(error);
      } else {
        resolve(token);
      }
    });
    
    this.failedQueue = [];
  }

  private getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('token');
    }
    return null;
  }

  private getRefreshToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('refreshToken');
    }
    return null;
  }

  private setTokens(token: string, refreshToken: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token);
      localStorage.setItem('refreshToken', refreshToken);
    }
  }

  private clearTokens(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    }
  }

  private async refreshToken(): Promise<void> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    try {
      // Use a different axios instance to avoid interceptor loops
      const refreshResponse = await axios.post(
        `${getBackendUrl()}/auth/refresh`,
        { refreshToken },
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 5000,
        }
      );

      const { token } = refreshResponse.data;
      if (token) {
        localStorage.setItem('token', token);
      } else {
        throw new Error('No token received from refresh');
      }
    } catch (error) {
      // If refresh fails, clear tokens and throw error
      this.clearTokens();
      throw error;
    }
  }

  // Auth methods
  async login(login: string, password: string) {
    const response = await this.client.post('/auth/login', { login, password });
    const { token, refreshToken, user } = response.data;
    
    if (token && refreshToken) {
      this.setTokens(token, refreshToken);
      localStorage.setItem('user', JSON.stringify(user));
    }
    
    return response.data;
  }

  async logout() {
    try {
      await this.client.post('/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      this.clearTokens();
    }
  }

  async getProfile() {
    const response = await this.client.get('/auth/profile');
    return response.data;
  }

  async changePassword(currentPassword: string, newPassword: string) {
    const response = await this.client.put('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return response.data;
  }

  // User methods
  async getUsers(params?: any) {
    const response = await this.client.get('/users', { params });
    return response.data;
  }

  async getUserById(id: string) {
    const response = await this.client.get(`/users/${id}`);
    return response.data;
  }

  async createUser(userData: any) {
    const response = await this.client.post('/users', userData);
    return response.data;
  }

  async updateUser(id: string, userData: any) {
    const response = await this.client.put(`/users/${id}`, userData);
    return response.data;
  }

  async deleteUser(id: string) {
    const response = await this.client.delete(`/users/${id}`);
    return response.data;
  }

  async generateUID() {
    const response = await this.client.post('/users/generate-uid');
    return response.data;
  }

  async generatePassword() {
    const response = await this.client.post('/users/generate-password');
    return response.data;
  }

  // Card Holder methods
  async getCardHolders(params?: any) {
    const response = await this.client.get('/card-holders', { params });
    return response.data;
  }

  async createCardHolder(cardHolderData: any) {
    const response = await this.client.post('/card-holders', cardHolderData);
    return response.data;
  }

  async updateCardHolder(id: string, cardHolderData: any) {
    const response = await this.client.put(`/card-holders/${id}`, cardHolderData);
    return response.data;
  }

  // Card methods
  async getCards(params?: any) {
    const response = await this.client.get('/cards', { params });
    return response.data;
  }

  async getMyCard() {
    const response = await this.client.get('/cards/my-card');
    return response.data;
  }

  async createCard(cardData: any) {
    const response = await this.client.post('/cards', cardData);
    return response.data;
  }

  async printCard(cardId: string) {
    const response = await this.client.post(`/cards/${cardId}/print`);
    return response.data;
  }

  async markCardAsPrinted(studentId: string) {
    const response = await this.client.post(`/student-approvals/mark-printed/${studentId}`);
    return response.data;
  }

  // Reissue methods
  async getReissueRequests(params?: any) {
    const response = await this.client.get('/reissue', { params });
    return response.data;
  }

  async getMyReissueRequests() {
    const response = await this.client.get('/reissue/my-requests');
    return response.data;
  }

  async createReissueRequest(requestData: any) {
    let config = {};
    if (requestData instanceof FormData) {
      config = { headers: { 'Content-Type': 'multipart/form-data' } };
    }
    const response = await this.client.post('/reissue/request', requestData, config);
    return response.data;
  }

  async approveReissueRequest(requestId: string) {
    const response = await this.client.put(`/reissue/${requestId}/approve`);
    return response.data;
  }

  async rejectReissueRequest(requestId: string, reason: string) {
    const response = await this.client.put(`/reissue/${requestId}/reject`, { reason });
    return response.data;
  }

  // Analytics methods
  async getDashboardStats() {
    const response = await this.client.get('/analytics/dashboard');
    return response.data;
  }

  async getCardStats(params?: any) {
    const response = await this.client.get('/analytics/cards', { params });
    return response.data;
  }

  // Department management methods
  async getDepartments() {
    const response = await this.client.get('/departments');
    return response.data;
  }

  async createDepartment(data: { name: string; type: string }) {
    const response = await this.client.post('/departments', data);
    return response.data;
  }

  async updateDepartment(id: string, data: { name: string; type: string }) {
    const response = await this.client.put(`/departments/${id}`, data);
    return response.data;
  }

  async deleteDepartment(id: string) {
    const response = await this.client.delete(`/departments/${id}`);
    return response.data;
  }

  // User permission management methods
  async getUserPermissions(userId: string) {
    const response = await this.client.get(`/user-permissions/${userId}`);
    return response.data;
  }

  async assignUserToDepartment(data: { userId: string; departmentId: string }) {
    const response = await this.client.post('/user-permissions/assign-department', data);
    return response.data;
  }

  async updateUserPermissions(data: { userId: string; permissions: string[] }) {
    const response = await this.client.put('/user-permissions/update-permissions', data);
    return response.data;
  }

  async removeUserFromDepartment(userId: string, departmentId: string) {
    const response = await this.client.delete(`/user-permissions/remove-department/${userId}/${departmentId}`);
    return response.data;
  }

  async checkUserPermission(userId: string, permission: string) {
    const response = await this.client.get(`/user-permissions/check/${userId}/${permission}`);
    return response.data;
  }

  async getAllUsersWithPermissions() {
    const response = await this.client.get('/user-permissions/all');
    return response.data;
  }

  // File upload methods
  async uploadFile(file: File, type: 'photos' | 'proofs' | 'cards') {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    const response = await this.client.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  // Generic HTTP methods
  async get<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.get(url, config);
    return response.data;
  }

  async post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.post(url, data, config);
    return response.data;
  }

  async put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.put(url, data, config);
    return response.data;
  }

  async delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.delete(url, config);
    return response.data;
  }

  // Generic request method
  async request<T = any>(config: AxiosRequestConfig): Promise<T> {
    const response = await this.client.request(config);
    return response.data;
  }

  // Direct access to axios instance for custom requests
  get axios() {
    return this.client;
  }
}

export const apiClient = new ApiClient();
export default apiClient;