import { PartialType } from '@nestjs/swagger';
import { IsOptional, IsNumber, IsUUID, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CreateVehicleDto, VehicleType } from './create-vehicule.dto';
import { IsValidVehicleDoors } from 'src/common/validators/vehicle-doors.validator';

export class UpdateVehicleDto extends PartialType(CreateVehicleDto) {
  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({
    description: 'ID de la catégorie',
    example: 1
  })
  categorieId?: number;

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({
    description: 'ID de l\'agence',
    example: '9a8b7c6d-5e4f-3g2h-1i0j-klmnopqrstuv'
  })
  agenceId?: string;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({
    description: 'ID du modèle',
    example: 1
  })
  modeleId?: number;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({
    description: 'ID de la marque',
    example: 1
  })
  marqueId?: number;

  @IsOptional()
  @ApiPropertyOptional({
    description: 'Description du véhicule',
    example: 'Véhicule en excellent état, faible kilométrage, idéal pour la famille.'
  })
  description?: string;

  @IsOptional()
  @IsEnum(VehicleType)
  @ApiPropertyOptional({
    description: 'Type de véhicule',
    enum: VehicleType,
    example: VehicleType.VOITURE
  })
  type?: VehicleType;

  @IsOptional()
  @IsNumber()
  @IsValidVehicleDoors()
  @ApiPropertyOptional({
    description: 'Nombre de portes (0-1 pour moto, minimum 2 pour autres véhicules)',
    example: 4
  })
  nombrePortes?: number;
}
