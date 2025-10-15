import { ApiProperty } from '@nestjs/swagger';

export class ReservationStatsDto {
  @ApiProperty({ description: 'Nombre de réservations en attente' })
  en_attente: number;

  @ApiProperty({ description: 'Nombre de réservations en attente de paiement' })
  pending_payment: number;

  @ApiProperty({ description: 'Nombre de réservations approuvées' })
  approuvee: number;

  @ApiProperty({ description: 'Nombre de réservations annulées' })
  annulee: number;

  @ApiProperty({ description: 'Nombre de réservations terminées' })
  terminee: number;

  @ApiProperty({ description: 'Nombre total de réservations' })
  total: number;
} 