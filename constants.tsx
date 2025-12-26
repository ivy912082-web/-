
import { Material, Location, InventoryItem, Transaction, TransactionType } from './types';

export const MATERIALS: Material[] = [
  { id: 'M001', name: '五層瓦楞紙箱 A', type: '紙箱', unit: '個', minStock: 200 },
  { id: 'M002', name: '三層瓦楞紙箱 B', type: '紙箱', unit: '個', minStock: 150 },
  { id: 'M003', name: '防靜電氣泡袋', type: '緩衝材', unit: '卷', minStock: 50 },
  { id: 'M004', name: '封箱膠帶 (透明)', type: '膠帶', unit: '卷', minStock: 100 },
  { id: 'M005', name: 'PE 拉伸膜', type: '包裝膜', unit: '卷', minStock: 30 },
];

export const LOCATIONS: Location[] = [
  { id: 'L-A1-01', zone: 'A', rack: '01', level: 1 },
  { id: 'L-A1-02', zone: 'A', rack: '01', level: 2 },
  { id: 'L-A2-01', zone: 'A', rack: '02', level: 1 },
  { id: 'L-B1-01', zone: 'B', rack: '01', level: 1 },
  { id: 'L-C1-01', zone: 'C', rack: '01', level: 1 },
];

export const INITIAL_INVENTORY: InventoryItem[] = [
  { id: 'I001', materialId: 'M001', locationId: 'L-A1-01', quantity: 450 },
  { id: 'I002', materialId: 'M002', locationId: 'L-A1-02', quantity: 120 },
  { id: 'I003', materialId: 'M003', locationId: 'L-B1-01', quantity: 45 },
  { id: 'I004', materialId: 'M004', locationId: 'L-C1-01', quantity: 85 },
];

export const INITIAL_TRANSACTIONS: Transaction[] = [
  { id: 'T001', materialId: 'M001', type: TransactionType.IN, quantity: 100, date: '2023-11-20 10:00', operator: '陳小明', remarks: '採購進貨' },
  { id: 'T002', materialId: 'M002', type: TransactionType.OUT, quantity: 50, date: '2023-11-20 14:30', operator: '王大華', remarks: '電商出貨使用' },
];
