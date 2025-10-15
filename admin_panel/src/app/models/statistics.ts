export interface DashboardStats {
  totalVehicles: number;
  activeClients: number;
  reservations: {
    en_attente: number;
    pending_payment: number;
    approuvee: number;
    annulee: number;
    terminee: number;
    total: number;
  };
  monthlyRevenue: number;
  topVehicles: {
    id: string;
    marque: string;
    modele: string;
    rentalCount: number;
  }[];
  monthlyRentals: {
    month: string;
    count: number;
  }[];
}

export interface VehicleStats {
  id: string;
  marque: string;
  modele: string;
  categorie: string;
  totalRentals: number;
  revenue: number;
  availability: string; // "Disponible" ou "Non disponible"
}

export interface RevenueStats {
  monthlyRevenue: { data: Record<string, number> };
  revenueByCategory: { data: Record<string, number> };
  totalRevenue: number;
} 