import { PartialType } from '@nestjs/mapped-types';
import { CreateOptionDto } from './create-options.dto';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateOptionDto extends PartialType(CreateOptionDto) {
    @ApiProperty({
        description: 'All fields are optional in update operation',
        required: false
    })
    _note?: string;
}
