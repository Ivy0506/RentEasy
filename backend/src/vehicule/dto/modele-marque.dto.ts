import { ApiProperty } from '@nestjs/swagger';

export class ModeleMarqueDto {
    @ApiProperty({
        description: 'Marque du véhicule',
        example: 'Toyota'
    })
    marque: string;

    @ApiProperty({
        description: 'Modèle du véhicule',
        example: 'Corolla'
    })
    modele: string;
} 