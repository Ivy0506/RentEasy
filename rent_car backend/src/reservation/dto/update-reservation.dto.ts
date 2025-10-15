import { PartialType } from '@nestjs/mapped-types';
import { CreateReservationDto } from './create-reservation.dto';
import { ReservationStatus } from '../entities/reservation.entity';

export class UpdateReservationDto extends PartialType(CreateReservationDto) {
  statut: ReservationStatus;
  status(id: number, status: any) {
    throw new Error('Method not implemented.');
  }
  optionIds: any;
}

