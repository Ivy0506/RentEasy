import { ApiProperty } from '@nestjs/swagger';

export class MonthlyRevenueDto {
  @ApiProperty({ 
    description: 'Revenus par mois (format: YYYY-MM)',
    example: {
      '2024-01': 1500,
      '2024-02': 2000,
      '2024-03': 1800
    }
  })
  data: Record<string, number>;
} 