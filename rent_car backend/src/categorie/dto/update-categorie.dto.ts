import { IsOptional, IsString } from 'class-validator';

export class UpdateCategorieDto {
  @IsOptional()
  @IsString()
  nom?: string;

  @IsOptional()
  @IsString()
  description?: string;
}