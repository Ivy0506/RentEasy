import { ApiProperty } from '@nestjs/swagger';

export class MonthlyRentalDto {
  @ApiProperty({ description: 'Mois (format: YYYY-MM)' })
  month: string;

  @ApiProperty({ description: 'Nombre de locations' })
  count: number;
} 