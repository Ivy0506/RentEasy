import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsInt, Min, Max, IsString, Length } from 'class-validator';

export class CreateAvisDto {
  @IsInt()
  @Min(1)
  @Max(5)
  @ApiPropertyOptional()
  note: number; // La note de l'avis, entre 1 et 5

  @IsString()
  @ApiPropertyOptional()
  @IsNotEmpty()
  @Length(5, 500)
  commentaire: string; // Le commentaire de l'avis

  @IsInt()
  @ApiPropertyOptional()
  vehiculeId: number; // ID du véhicule concerné
}
