import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsInt, IsEnum, IsBoolean } from 'class-validator';

export enum ModeAbpResv {
  AUTOMATIQUE = 'automatique',
  MANUEL = 'manuel',
}

export class CreateParametresDto {
  @IsString()
  @ApiPropertyOptional()
  id: string;

  @IsInt()
  @ApiPropertyOptional()
  delai_disponibilite: number;

  @IsEnum(ModeAbpResv)
  @ApiPropertyOptional()
  modeAbpResv: ModeAbpResv;

  @IsInt()
  @ApiPropertyOptional()
  dureeMaxLoc: number;

  @IsBoolean()
  @ApiPropertyOptional()
  annulPossb: boolean;

  @IsInt()
  @ApiPropertyOptional()
  delaiAnnul: number;
  
  // Ajout de l'ID de l'agence
  @IsString()
  @ApiPropertyOptional()
  agenceId: string;
}
