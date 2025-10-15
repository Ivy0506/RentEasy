import { IsNotEmpty, IsString, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateModeleDto {
    @IsNotEmpty()
    @IsString()
    @ApiProperty({
        description: 'Nom du modèle',
        example: 'Corolla'
    })
    nom: string;

    @IsNotEmpty()
    @IsNumber()
    @ApiProperty({
        description: 'ID de la marque associée',
        example: 1
    })
    marqueId: number;
} 