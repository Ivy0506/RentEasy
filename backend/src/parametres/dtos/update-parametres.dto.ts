import { PartialType } from '@nestjs/mapped-types';
import { CreateParametresDto } from './create-parametres.dto';
import { IsOptional, IsEnum, IsBoolean, IsInt } from 'class-validator';
import { ModeAbpResv } from './create-parametres.dto';

export class UpdateParametresDto extends PartialType(CreateParametresDto) {
  @IsOptional()
  @IsInt()
  delai_disponibilite?: number;

  @IsOptional()
  @IsEnum(ModeAbpResv)
  modeAbpResv?: ModeAbpResv;

  @IsOptional()
  @IsInt()
  dureeMaxLoc?: number;

  @IsOptional()
  @IsBoolean()
  annulPossb?: boolean;

  @IsOptional()
  @IsInt()
  delaiAnnul?: number;
}
