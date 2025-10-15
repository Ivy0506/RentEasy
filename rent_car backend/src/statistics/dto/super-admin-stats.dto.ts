import { ApiProperty } from '@nestjs/swagger';

export class AgencePerformanceDto {
  @ApiProperty({ description: 'ID de l\'agence' })
  id: string;

  @ApiProperty({ description: 'Nom de l\'agence' })
  nom: string;

  @ApiProperty({ description: 'Chiffre d\'affaires total' })
  chiffreAffaires: number;

  @ApiProperty({ description: 'Nombre total de réservations' })
  totalReservations: number;

  @ApiProperty({ description: 'Taux de réservation (%)' })
  tauxReservation: number;
}

export class VehiclePerformanceDto {
  @ApiProperty({ description: 'ID du véhicule' })
  id: string;

  @ApiProperty({ description: 'Marque du véhicule' })
  marque: string;

  @ApiProperty({ description: 'Modèle du véhicule' })
  modele: string;

  @ApiProperty({ description: 'Nombre total de locations' })
  totalLocations: number;

  @ApiProperty({ description: 'Revenus générés' })
  revenus: number;

  @ApiProperty({ description: 'Taux d\'utilisation (%)' })
  tauxUtilisation: number;
}

export class SystemStatusDto {
  @ApiProperty({ description: 'Nombre d\'agences actives' })
  agencesActives: number;

  @ApiProperty({ description: 'Nombre d\'agences inactives' })
  agencesInactives: number;

  @ApiProperty({ description: 'Nombre de véhicules disponibles' })
  vehiculesDisponibles: number;

  @ApiProperty({ description: 'Nombre de véhicules indisponibles' })
  vehiculesIndisponibles: number;

  @ApiProperty({ description: 'Nombre de nouveaux clients ce mois' })
  nouveauxClients: number;
}

export class AlertDto {
  @ApiProperty({ description: 'ID de l\'agence concernée' })
  agenceId: string;

  @ApiProperty({ description: 'Nom de l\'agence' })
  agenceNom: string;

  @ApiProperty({ description: 'Type d\'alerte' })
  type: 'FAIBLE_RESERVATION' | 'VEHICULE_INDISPO' | 'COMMENTAIRE_CLIENT';

  @ApiProperty({ description: 'Message d\'alerte' })
  message: string;

  @ApiProperty({ description: 'Date de l\'alerte' })
  date: Date;
}

export class UserRoleBreakdownDto {
  @ApiProperty({ description: 'Nombre total d\'utilisateurs' })
  total: number;
  @ApiProperty({ description: 'Nombre de clients' })
  clients: number;
  @ApiProperty({ description: 'Nombre d\'admins d\'agence' })
  adminsAgence: number;
  @ApiProperty({ description: 'Nombre de super admins' })
  superAdmins: number;
}

export class VehicleStatusBreakdownDto {
  @ApiProperty({ description: 'Nombre total de véhicules' })
  total: number;
  @ApiProperty({ description: 'Nombre de véhicules disponibles' })
  available: number;
  @ApiProperty({ description: 'Nombre de véhicules loués' })
  rented: number;
}

export class ReservationStatusBreakdownDto {
  @ApiProperty({ description: 'Nombre total de réservations' })
  total: number;
  @ApiProperty({ description: 'Réservations à venir' })
  upcoming: number;
  @ApiProperty({ description: 'Réservations en cours' })
  ongoing: number;
  @ApiProperty({ description: 'Réservations terminées' })
  completed: number;
  @ApiProperty({ description: 'Réservations annulées' })
  cancelled: number;
  @ApiProperty({ description: 'Réservations en attente' })
  pending: number;
}

export class RevenueBreakdownDto {
  @ApiProperty({ description: 'Revenu aujourd\'hui' })
  today: number;
  @ApiProperty({ description: 'Revenu cette semaine' })
  week: number;
  @ApiProperty({ description: 'Revenu ce mois' })
  month: number;
  @ApiProperty({ description: 'Revenu cette année' })
  year: number;
  @ApiProperty({ description: 'Revenu par catégorie' })
  byCategory: { [category: string]: number };
  @ApiProperty({ description: 'Revenu par ville' })
  byCity: { [city: string]: number };
}

export class TopClientDto {
  @ApiProperty({ description: 'ID du client' })
  id: string;
  @ApiProperty({ description: 'Nom du client' })
  nom: string;
  @ApiProperty({ description: 'Email du client' })
  email: string;
  @ApiProperty({ description: 'Nombre de réservations' })
  bookings: number;
  @ApiProperty({ description: 'Total dépensé' })
  totalSpent: number;
}

export class VehicleAvailabilityChartDto {
  @ApiProperty({ description: 'Nombre de véhicules disponibles' })
  available: number;
  @ApiProperty({ description: 'Nombre de véhicules loués' })
  rented: number;
}

export class BookingTrendDto {
  @ApiProperty({ description: 'Période (jour/semaine/mois)' })
  period: string;
  @ApiProperty({ description: 'Nombre de réservations' })
  count: number;
}

export class AdminRoleCountDto {
  @ApiProperty({ description: 'Rôle' })
  role: string;
  @ApiProperty({ description: 'Nombre d\'utilisateurs' })
  count: number;
}

export class ActivityDto {
  @ApiProperty({ description: 'Titre de l\'activité' })
  title: string;
  @ApiProperty({ description: 'Description de l\'activité' })
  description: string;
  @ApiProperty({ description: 'Date/heure de l\'activité' })
  time: Date;
}

export class PendingApprovalDto {
  @ApiProperty({ description: 'ID de la réservation' })
  id: number;
  @ApiProperty({ description: 'Nom du client' })
  clientName: string;
  @ApiProperty({ description: 'Statut' })
  statut: string;
  @ApiProperty({ description: 'Date de début' })
  dateDebut: Date;
  @ApiProperty({ description: 'Date de fin' })
  dateFin: Date;
}

export class SuperAdminStatsDto {
  @ApiProperty({ description: 'Statistiques globales' })
  globalStats: {
    totalReservations: number;
    revenusGlobaux: number;
    totalAgences: number;
    totalClients: number;
  };

  @ApiProperty({ type: UserRoleBreakdownDto, description: 'Répartition des utilisateurs par rôle' })
  userRoleBreakdown: UserRoleBreakdownDto;

  @ApiProperty({ type: VehicleStatusBreakdownDto, description: 'Répartition des véhicules par statut' })
  vehicleStatusBreakdown: VehicleStatusBreakdownDto;

  @ApiProperty({ type: ReservationStatusBreakdownDto, description: 'Répartition des réservations par statut' })
  reservationStatusBreakdown: ReservationStatusBreakdownDto;

  @ApiProperty({ type: RevenueBreakdownDto, description: 'Répartition des revenus' })
  revenueBreakdown: RevenueBreakdownDto;

  @ApiProperty({ type: [TopClientDto], description: 'Top clients' })
  topClients: TopClientDto[];

  @ApiProperty({ type: VehicleAvailabilityChartDto, description: 'Données pour le graphique de disponibilité des véhicules' })
  vehicleAvailabilityChart: VehicleAvailabilityChartDto;

  @ApiProperty({ type: [BookingTrendDto], description: 'Tendances des réservations' })
  bookingTrends: BookingTrendDto[];

  @ApiProperty({ type: [AdminRoleCountDto], description: 'Nombre d\'admins par rôle' })
  adminRoleCounts: AdminRoleCountDto[];

  @ApiProperty({ type: [ActivityDto], description: 'Activités récentes' })
  recentActivities: ActivityDto[];

  @ApiProperty({ type: [PendingApprovalDto], description: 'Réservations en attente d\'approbation' })
  pendingApprovals: PendingApprovalDto[];

  @ApiProperty({ type: [AgencePerformanceDto], description: 'Classement des agences les plus performantes' })
  topAgences: AgencePerformanceDto[];

  @ApiProperty({ type: [VehiclePerformanceDto], description: 'Véhicules les plus loués' })
  topVehicules: VehiclePerformanceDto[];

  @ApiProperty({ type: SystemStatusDto, description: 'État général du système' })
  systemStatus: SystemStatusDto;

  @ApiProperty({ type: [AlertDto], description: 'Alertes et notifications' })
  alertes: AlertDto[];

  @ApiProperty({ description: 'Revenus mensuels (clé = mois, valeur = montant)' })
  monthlyRevenue: { [month: string]: number };
} 