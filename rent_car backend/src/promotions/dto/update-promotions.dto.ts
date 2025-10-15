import { PartialType } from '@nestjs/mapped-types';
import { CreatePromotionDto } from './create-promotions.dto';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsDateString } from 'class-validator';

export class UpdatePromotionDto extends PartialType(CreatePromotionDto) {
    @IsString()
    @IsOptional()
    @ApiProperty({
        description: 'ID de l\'administrateur d\'agence qui modifie la promotion',
        example: '0936ea16-4ba1-4f81-a1fc-6801f3ba5a43',
        required: false
    })
    adminAgenceId?: string;

    @IsOptional()
    @IsDateString()
    @ApiProperty({
        description: 'Date de début de la promotion',
        example: '2025-05-16T00:00:00.000Z',
        required: false,
    })
    startDate?: string;

    @IsOptional()
    @IsDateString()
    @ApiProperty({
        description: 'Date de fin de la promotion',
        example: '2025-05-20T00:00:00.000Z',
        required: false,
    })
    endDate?: string;
}
