import { ApiProperty } from '@nestjs/swagger';
import { ReservationStatsDto } from './reservation-stats.dto';
import { TopVehicleDto } from './top-vehicle.dto';
import { MonthlyRentalDto } from './monthly-rental.dto';
import { MonthlyRevenueDto } from './monthly-revenue.dto';
import { RevenueByCategoryDto } from './revenue-by-category.dto';

export class DashboardStatsDto {
  @ApiProperty({ description: 'Nombre total de véhicules disponibles' })
  totalVehicles: number;

  @ApiProperty({ description: 'Nombre de clients actifs' })
  activeClients: number;

  @ApiProperty({ type: ReservationStatsDto, description: 'Statistiques des réservations' })
  reservations: ReservationStatsDto;

  @ApiProperty({ description: 'Revenus du mois en cours' })
  monthlyRevenue: number;

  @ApiProperty({ 
    type: [TopVehicleDto],
    description: 'Top 5 des véhicules les plus loués'
  })
  topVehicles: TopVehicleDto[];

  @ApiProperty({ 
    type: [MonthlyRentalDto],
    description: 'Statistiques mensuelles des locations'
  })
  monthlyRentals: MonthlyRentalDto[];
}

export class VehicleStatsDto {
  @ApiProperty({ description: 'ID du véhicule' })
  id: string;

  @ApiProperty({ description: 'Marque du véhicule' })
  marque: string;

  @ApiProperty({ description: 'Modèle du véhicule' })
  modele: string;

  @ApiProperty({ description: 'Catégorie du véhicule' })
  categorie: string;

  @ApiProperty({ description: 'Nombre total de locations' })
  totalRentals: number;

  @ApiProperty({ description: 'Revenus générés' })
  revenue: number;

  @ApiProperty({ 
    enum: ['Disponible', 'Non disponible'],
    description: 'État de disponibilité du véhicule'
  })
  availability: 'Disponible' | 'Non disponible';
}

export class RevenueStatsDto {
  @ApiProperty({ 
    type: MonthlyRevenueDto,
    description: 'Revenus mensuels'
  })
  monthlyRevenue: MonthlyRevenueDto;

  @ApiProperty({ 
    type: RevenueByCategoryDto,
    description: 'Revenus par catégorie de véhicule'
  })
  revenueByCategory: RevenueByCategoryDto;

  @ApiProperty({ description: 'Revenu total' })
  totalRevenue: number;
} 