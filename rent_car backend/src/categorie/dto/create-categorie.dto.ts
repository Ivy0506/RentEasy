import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateCategorieDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ example: 'SUV' })
  nom: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ example: 'Véhicules spacieux adaptés aux familles' })
  description?: string;
}