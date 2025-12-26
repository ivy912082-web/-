
export enum TransactionType {
  IN = '入庫',
  OUT = '出庫'
}

export interface Material {
  id: string;
  name: string;
  type: string;
  unit: string;
  minStock: number;
}

export interface InventoryItem {
  id: string;
  materialId: string;
  locationId: string;
  quantity: number;
}

export interface Location {
  id: string;
  zone: string;
  rack: string;
  level: number;
}

export interface Transaction {
  id: string;
  materialId: string;
  type: TransactionType;
  quantity: number;
  date: string;
  operator: string;
  remarks: string;
}

export interface DashboardStats {
  totalItems: number;
  lowStockItems: number;
  recentTransactions: number;
  utilizationRate: number;
}
