import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateMarqueDto {
    @IsNotEmpty()
    @IsString()
    @ApiProperty({
        description: 'Nom de la marque',
        example: 'Toyota'
    })
    nom: string;
} 