import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { ReservationStatus } from '../../reservation/entities/reservation.entity';

export class UpdateReservationStatusDto {
  @ApiProperty({ enum: ReservationStatus, description: 'Nouveau statut de la réservation' })
  @IsEnum(ReservationStatus)
  @IsNotEmpty()
  statut: ReservationStatus;
}