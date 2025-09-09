// Database utility functions

import { BaseEntity, QueryOptions } from './types';

/**
 * Generate a unique ID for new records
 */
export function generateId(): string {
  return `wa_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Prepare data for creation by adding required fields
 */
export function prepareCreateData<T extends Partial<BaseEntity>>(
  data: T,
  userId: string = 'demo-user-123'
): T & Pick<BaseEntity, 'createdBy' | 'updatedBy'> {
  return {
    ...data,
    createdBy: userId,
    updatedBy: userId,
  };
}

/**
 * Prepare data for update by adding required fields
 */
export function prepareUpdateData<T extends Partial<BaseEntity>>(
  data: T,
  userId: string = 'demo-user-123'
): T & Pick<BaseEntity, 'updatedBy'> {
  return {
    ...data,
    updatedBy: userId,
  };
}

/**
 * Build query options for database operations
 */
export function buildQueryOptions(options: QueryOptions = {}): QueryOptions {
  const defaultOptions: QueryOptions = {
    take: 100,
    skip: 0,
    orderBy: { createdAt: 'desc' },
  };

  return { ...defaultOptions, ...options };
}

/**
 * Build pagination parameters
 */
export function buildPagination(page: number = 1, limit: number = 20) {
  return {
    skip: (page - 1) * limit,
    take: limit,
  };
}

/**
 * Transform database response to include pagination info
 */
export function transformPaginatedResponse<T>(
  data: T[],
  total: number,
  page: number = 1,
  limit: number = 20
) {
  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: page * limit < total,
      hasPrev: page > 1,
    },
  };
}

/**
 * Filter data by company ID (for multi-tenancy)
 */
export function filterByCompany<T extends { tenantId: string }>(
  data: T[],
  tenantId: string
): T[] {
  return data.filter(item => item.tenantId === tenantId);
}

/**
 * Sort data by field
 */
export function sortData<T>(
  data: T[],
  field: keyof T,
  direction: 'asc' | 'desc' = 'asc'
): T[] {
  return [...data].sort((a, b) => {
    const aVal = a[field];
    const bVal = b[field];

    if (aVal === null || aVal === undefined) return 1;
    if (bVal === null || bVal === undefined) return -1;

    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return direction === 'asc' 
        ? aVal.localeCompare(bVal)
        : bVal.localeCompare(aVal);
    }

    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return direction === 'asc' ? aVal - bVal : bVal - aVal;
    }

    if (aVal instanceof Date && bVal instanceof Date) {
      return direction === 'asc' 
        ? aVal.getTime() - bVal.getTime()
        : bVal.getTime() - aVal.getTime();
    }

    return 0;
  });
}

/**
 * Search data by text fields
 */
export function searchData<T>(
  data: T[],
  searchTerm: string,
  searchFields: (keyof T)[]
): T[] {
  if (!searchTerm.trim()) return data;

  const term = searchTerm.toLowerCase();
  
  return data.filter(item => 
    searchFields.some(field => {
      const value = item[field];
      if (typeof value === 'string') {
        return value.toLowerCase().includes(term);
      }
      return false;
    })
  );
}

/**
 * Group data by field
 */
export function groupData<T>(
  data: T[],
  groupBy: keyof T
): Record<string, T[]> {
  return data.reduce((groups, item) => {
    const key = String(item[groupBy]);
    if (!groups[key]) {
      groups[key] = [];
    }
    groups[key].push(item);
    return groups;
  }, {} as Record<string, T[]>);
}

/**
 * Calculate statistics for numeric fields
 */
export function calculateStats<T>(
  data: T[],
  field: keyof T
): { min: number; max: number; avg: number; sum: number; count: number } {
  const numericValues = data
    .map(item => item[field])
    .filter(value => typeof value === 'number') as number[];

  if (numericValues.length === 0) {
    return { min: 0, max: 0, avg: 0, sum: 0, count: 0 };
  }

  const sum = numericValues.reduce((acc, val) => acc + val, 0);
  const avg = sum / numericValues.length;
  const min = Math.min(...numericValues);
  const max = Math.max(...numericValues);

  return { min, max, avg, sum, count: numericValues.length };
}

/**
 * Format date for display
 */
export function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Format file size
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Sanitize string input
 */
export function sanitizeString(input: string): string {
  return input
    .trim()
    .replace(/[<>]/g, '')
    .substring(0, 1000); // Limit length
}

/**
 * Create a deep copy of an object
 */
export function deepCopy<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime()) as T;
  if (obj instanceof Array) return obj.map(item => deepCopy(item)) as T;
  if (typeof obj === 'object') {
    const copied = {} as T;
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        copied[key] = deepCopy(obj[key]);
      }
    }
    return copied;
  }
  return obj;
}

/**
 * Debounce function calls
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

/**
 * Throttle function calls
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
} 