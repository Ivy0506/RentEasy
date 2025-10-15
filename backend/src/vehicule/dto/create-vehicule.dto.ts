import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNumber, IsBoolean, IsOptional, IsUUID, IsNotEmpty, IsEnum, Min, Max } from 'class-validator';
import { IsValidVehicleDoors } from 'src/common/validators/vehicle-doors.validator';

export enum VehicleType {
  VOITURE = 'voiture',
  MOTO = 'moto',
  CAMION = 'camion',
  BUS = 'bus'
}

export class CreateVehicleDto {
  @IsNumber()
  @ApiProperty({
    description: 'ID du modèle',
    example: 1
  })
  modeleId: number;

  @IsNumber()
  @ApiProperty({
    description: 'ID de la marque',
    example: 1
  })
  marqueId: number;

  @IsString()
  @ApiProperty({
    description: 'Couleur du véhicule',
    example: 'Noir'
  })
  couleur: string;

  @IsString()
  @ApiProperty({
    description: 'Numéro d\'immatriculation (doit être unique)',
    example: '123 ABC 45'
  })
  matricule: string;

  @IsNumber()
  @ApiProperty({
    description: 'Tarif journalier de location',
    example: 50
  })
  tarifJournalier: number;

  @IsBoolean()
  @IsOptional()
  @ApiPropertyOptional({
    description: 'Disponibilité du véhicule',
    example: true
  })
  disponible?: boolean;

  @IsNumber()
  @ApiProperty({
    description: 'ID de la catégorie',
    example: 1
  })
  categorieId: number;

  @IsUUID()
  @ApiProperty({
    description: 'ID de l\'agence',
    example: '9a8b7c6d-5e4f-3g2h-1i0j-klmnopqrstuv'
  })
  agenceId: string;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({
    description: 'URL de l\'image du véhicule',
    example: 'https://example.com/images/car.jpg'
  })
  imageUrl?: string;

  @IsNumber()
  @IsOptional()
  @ApiPropertyOptional({
    description: 'Année de fabrication',
    example: 2020
  })
  annee?: number;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({
    description: 'Type de carburant',
    example: 'Diesel'
  })
  carburant?: string;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({
    description: 'Type de transmission',
    example: 'Automatique'
  })
  transmission?: string;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({
    description: 'Type de boîte de vitesse',
    example: 'Automatique'
  })
  boite?: string;

  @IsNumber()
  @IsOptional()
  @ApiPropertyOptional({
    description: 'Kilométrage du véhicule',
    example: 15000
  })
  kilometrage?: number;

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({
    description: 'Description du véhicule',
    example: 'Véhicule en excellent état, faible kilométrage, idéal pour la famille.'
  })
  description?: string;

  @IsNotEmpty()
  @IsEnum(VehicleType)
  @ApiProperty({
    description: 'Type de véhicule',
    enum: VehicleType,
    example: VehicleType.VOITURE
  })
  type: VehicleType;

  @IsNotEmpty()
  @IsNumber()
  @IsValidVehicleDoors()
  @ApiProperty({
    description: 'Nombre de portes (0-1 pour moto, minimum 2 pour autres véhicules)',
    example: 4
  })
  nombrePortes: number;

  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  @ApiProperty({
    description: 'Nombre de places dans le véhicule',
    example: 5
  })
  nombrePlaces: number;
}
