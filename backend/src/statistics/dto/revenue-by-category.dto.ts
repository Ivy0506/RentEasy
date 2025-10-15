import { ApiProperty } from '@nestjs/swagger';

export class RevenueByCategoryDto {
  @ApiProperty({
    description: 'Revenus par catégorie de véhicule',
    example: {
      'Berline': 5000,
      'SUV': 7500,
      'Citadine': 3000
    }
  })
  data: Record<string, number>;
} 