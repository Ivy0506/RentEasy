import { IsNotEmpty, IsNumber } from 'class-validator';

export class DeleteCategorieDto {
  @IsNotEmpty()
  @IsNumber()
  id: number; // L'ID de la catégorie à supprimer
}
