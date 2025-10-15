import { Controller, Post, Body, HttpException, HttpStatus } from '@nestjs/common';
import { ChatbotService } from './chatbot.service';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { ChatQuestionDto } from './dto/chat-question.dto';

@ApiTags('chatbot')
@Controller('api/chatbot')
export class ChatbotController {
  constructor(private readonly chatbotService: ChatbotService) {}

  @Public()
  @Post('ask')
  @ApiOperation({ summary: 'Poser une question au chatbot' })
  @ApiResponse({ status: 200, description: 'Réponse générée avec succès' })
  @ApiResponse({ status: 400, description: 'Question invalide' })
  @ApiResponse({ status: 500, description: 'Erreur serveur' })
  async askQuestion(@Body() chatQuestionDto: ChatQuestionDto) {
    try {
      const response = await this.chatbotService.processQuestion(chatQuestionDto.question);
      return { response };
    } catch (error) {
      throw new HttpException(
        error.message || 'Une erreur est survenue',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
} 