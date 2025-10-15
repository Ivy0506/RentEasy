import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsNotEmpty, IsBoolean, IsOptional } from 'class-validator';

export class CreateOptionDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({
    description: 'Name of the option',
    example: 'Baby Seat',
    required: true
  })
  nom: string;

  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'Description of the option',
    example: 'Comfortable seat for babies',
    required: false
  })
  description?: string;

  @IsNumber()
  @IsNotEmpty()
  @ApiProperty({
    description: 'Price of the option per day',
    example: 10.5,
    required: true
  })
  tarif: number;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({
    description: 'Whether the option is active',
    example: true,
    default: true,
    required: false
  })
  active?: boolean;

  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'ID of the agency that offers this option',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false
  })
  agenceId?: string;
}
