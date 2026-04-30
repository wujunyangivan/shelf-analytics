import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString: string) {
  return new Date(dateString).toLocaleString('en-SG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const STOCK_LEVEL_COLORS = {
  full: '#22c55e',
  partial: '#f59e0b',
  low: '#ef4444',
  empty: '#6b7280',
};

export const STOCK_LEVEL_LABELS = {
  full: 'Full',
  partial: 'Partial',
  low: 'Low',
  empty: 'Empty',
};

export const CHART_COLORS = [
  '#0ea5e9', '#8b5cf6', '#f59e0b', '#22c55e', '#ef4444',
  '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#6366f1',
  '#14b8a6', '#e11d48', '#a855f7', '#3b82f6', '#10b981',
];
