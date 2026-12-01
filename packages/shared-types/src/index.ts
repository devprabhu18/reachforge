// Shared API response types used across all services

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface HealthResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  service: string;
  version: string;
  uptime: number;
  timestamp: string;
}

export interface ReadinessResponse {
  ready: boolean;
  service: string;
  checks: ReadinessCheck[];
  timestamp: string;
}

export interface ReadinessCheck {
  name: string;
  status: 'pass' | 'fail';
  message?: string;
}

// Service names used for identification
export type ServiceName =
  | 'prospect-service'
  | 'campaign-service'
  | 'template-service'
  | 'outreach-service'
  | 'web';

// Generic ID type
export type EntityId = string;

// Timestamps used across entities
export interface Timestamps {
  createdAt: Date;
  updatedAt: Date;
}
