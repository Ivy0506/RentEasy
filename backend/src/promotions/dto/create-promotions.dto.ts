import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNumber, IsString, IsNotEmpty, Max, Min, IsUUID, IsOptional, IsDateString } from 'class-validator';

export class CreatePromotionDto {
  @IsNumber()
  @IsNotEmpty()
  @Min(5)
  @Max(80)
  @ApiProperty({
    description: 'Pourcentage de réduction pour la promotion (entre 5 et 80). Par exemple, 20 pour une réduction de 20%.',
    example: 15,
    minimum: 5,
    maximum: 80,
  })
  pourcentage: number;

  @IsBoolean()
  @ApiProperty({
    description: 'Indique si la promotion est disponible',
    example: true,
  })
  disponibilite: boolean;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({
    description: 'Statut de la promotion (actif, archivé, etc.)',
    example: 'actif',
  })
  status: string;

  @IsNumber()
  @IsOptional()
  @ApiProperty({
    description: 'ID du véhicule auquel s\'applique la promotion',
    example: 1,
    required: false,
  })
  vehiculeId?: number;

  @IsNumber()
  @IsOptional()
  @ApiProperty({
    description: 'ID de la catégorie à laquelle s\'applique la promotion',
    example: 1,
    required: false,
  })
  categorieId?: number;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({
    description: 'ID de l\'administrateur d\'agence qui crée la promotion',
    example: '0936ea16-4ba1-4f81-a1fc-6801f3ba5a43',
  })
  adminAgenceId: string;

  @IsOptional()
  @IsDateString()
  @ApiProperty({
    description: 'Date de début de la promotion',
    example: '2025-05-16T00:00:00.000Z',
    required: false,
  })
  startDate?: string;

  @IsOptional()
  @IsDateString()
  @ApiProperty({
    description: 'Date de fin de la promotion',
    example: '2025-05-20T00:00:00.000Z',
    required: false,
  })
  endDate?: string;
}
