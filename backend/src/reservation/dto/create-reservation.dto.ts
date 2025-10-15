import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsDate, IsDateString, IsEnum, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { ReservationStatus } from '../entities/reservation.entity';
import { MethodePaiement } from 'src/reglement/entities/reglement.entity';

export class CreateReservationDto {
  @IsDateString()
  @ApiProperty({
    description: 'Date de début de la réservation',
    example: '2023-12-15'
  })
  dateDebut: Date;

  @IsDateString()
  @ApiProperty({
    description: 'Date de fin de la réservation',
    example: '2023-12-20'
  })
  dateFin: Date;

  @IsNotEmpty()
  @IsNumber()
  @ApiProperty({
    description: 'ID du véhicule à réserver',
    example: 1
  })
  vehiculeId: number;

  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  @ApiPropertyOptional({
    description: 'Liste des IDs des options additionnelles (sièges bébé, GPS, etc.)',
    example: [1, 3],
    type: [Number]
  })
  optionIds?: number[];

  @IsNotEmpty()
  @IsEnum(MethodePaiement)
  @ApiProperty({
    description: 'Méthode de paiement',
    enum: MethodePaiement,
    example: MethodePaiement.CARTE
  })
  methode: MethodePaiement;
}