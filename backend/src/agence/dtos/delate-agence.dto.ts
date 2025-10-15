import { IsString } from 'class-validator';

export class DeleteAgenceDto {
  @IsString()
  id: string;
}
