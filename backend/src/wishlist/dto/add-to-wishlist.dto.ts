import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsNotEmpty } from 'class-validator';

export class AddToWishlistDto {
    @IsNumber()
    @IsNotEmpty()
    @ApiProperty({
        description: 'ID du véhicule à ajouter à la liste de souhaits',
        example: 1
    })
    vehiculeId: number;
} 