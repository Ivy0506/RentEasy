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
  topVehicles: Array<{
    id: string;
    marque: string;
    modele: string;
    rentalCount: number;
  }>;
  monthlyRentals: Array<{
    month: string;
    count: number;
  }>;
}

export interface VehicleStats {
  id: string;
  marque: string;
  modele: string;
  categorie: string;
  totalRentals: number;
  revenue: number;
  availability: 'Disponible' | 'Non disponible';
}

export interface RevenueStats {
  monthlyRevenue: {
    [month: string]: number;
  };
  revenueByCategory: {
    [category: string]: number;
  };
  totalRevenue: number;
}

export interface StatisticsResponse {
  dashboard: DashboardStats;
  vehicles: VehicleStats[];
  revenue: RevenueStats;
} 