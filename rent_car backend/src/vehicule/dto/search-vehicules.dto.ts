import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsUUID } from 'class-validator';

export class SearchVehiculesDto {
    @ApiProperty({
        description: 'Date de début (YYYY-MM-DD)',
        example: '2023-12-15',
    })
    @IsDateString()
    dateDebut: string;

    @ApiProperty({
        description: 'Date de fin (YYYY-MM-DD)',
        example: '2023-12-20',
    })
    @IsDateString()
    dateFin: string;

    @ApiProperty({
        description: 'ID de l\'agence (UUID)',
        example: '3b402fa2-b332-4dab-bad0-f06124d5773f',
    })
    @IsUUID()
    agenceId: string;
} 