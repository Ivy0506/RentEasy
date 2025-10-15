import { IsOptional, IsInt, Min, Max, IsString, Length } from 'class-validator';

export class UpdateAvisDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  note?: number; // La note de l'avis (facultative pour la mise à jour)

  @IsOptional()
  @IsString()
  @Length(5, 500)
  commentaire?: string; // Le commentaire de l'avis (facultatif pour la mise à jour)
}
