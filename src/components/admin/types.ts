// Tipos compartidos del panel de admin. Los montos/porcentajes viajan como
// number en el cliente (se formatean a string recién en la Server Action).

export interface AdminSector {
  id: string;
  name: string;
  commissionRate: number; // fracción 0-1 (0.10 = 10%)
  colorHex: string | null;
}

export interface AdminTable {
  id: string;
  label: string;
  sectorId: string;
  capacity: number;
  basePrice: number;
  posX: number; // % 0-100 sobre el croquis
  posY: number;
  isActive: boolean;
}
