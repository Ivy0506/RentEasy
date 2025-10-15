import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class ChatQuestionDto {
  @ApiProperty({
    description: 'La question à poser au chatbot',
    example: 'Quelles sont les voitures disponibles en diesel de moins de 5 ans ?'
  })
  @IsNotEmpty()
  @IsString()
  question: string;
} 