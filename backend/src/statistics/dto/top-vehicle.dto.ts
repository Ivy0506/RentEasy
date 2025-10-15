import { ApiProperty } from '@nestjs/swagger';

export class TopVehicleDto {
  @ApiProperty({ description: 'ID du véhicule' })
  id: string;

  @ApiProperty({ description: 'Marque du véhicule' })
  marque: string;

  @ApiProperty({ description: 'Modèle du véhicule' })
  modele: string;

  @ApiProperty({ description: 'Nombre de locations' })
  rentalCount: number;
} 