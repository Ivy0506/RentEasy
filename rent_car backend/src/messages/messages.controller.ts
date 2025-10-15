import { Controller, Post, Body, UseGuards, Request, Get, Param, Delete, Put } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody, ApiParam } from '@nestjs/swagger';
import { CreateMessageDto } from './dto/create-message.dto';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { User } from 'src/users/entities/user.entity';
import { Roles } from 'src/roles/roles.decorator';
import { Role } from 'src/roles/roles.enum';
import { RolesGuard } from 'src/roles/roles.guard';
import { SuperAdminGuard } from 'src/roles/super-admin.guard';

@ApiTags('messages')
@Controller('messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Envoyer un nouveau message' })
  @ApiResponse({ status: 201, description: 'Message envoyé avec succès.' })
  @ApiResponse({ status: 400, description: 'Données invalides.' })
  @ApiResponse({ status: 401, description: 'Non autorisé.' })
  @ApiResponse({ status: 404, description: 'Expéditeur, destinataire ou agence non trouvé.' })
  @ApiBody({ type: CreateMessageDto })
  async envoyerMessage(@Request() req, @Body() createMessageDto: CreateMessageDto) {
    return this.messagesService.envoyerMessage(req.user.id, createMessageDto);
  }

  @Get('sent')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Récupérer les messages envoyés par l\'utilisateur connecté' })
  @ApiResponse({ status: 200, description: 'Liste des messages envoyés.' })
  @ApiResponse({ status: 401, description: 'Non autorisé.' })
  async getSentMessages(@CurrentUser() user: User) {
    return this.messagesService.findSentMessages(user.id);
  }

  @Get('received')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Récupérer les messages reçus par l\'utilisateur connecté' })
  @ApiResponse({ status: 200, description: 'Liste des messages reçus.' })
  @ApiResponse({ status: 401, description: 'Non autorisé.' })
  async getReceivedMessages(@CurrentUser() user: User) {
    return this.messagesService.findReceivedMessages(user.id);
  }

  @Get('conversation/:messageId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Récupérer une conversation complète à partir d\'un message' })
  @ApiParam({ name: 'messageId', description: 'ID d\'un message dans la conversation.' })
  @ApiResponse({ status: 200, description: 'Détails de la conversation.' })
  @ApiResponse({ status: 401, description: 'Non autorisé.' })
  @ApiResponse({ status: 404, description: 'Conversation ou message non trouvé.' })
  async getConversation(@CurrentUser() user: User, @Param('messageId') messageId: string) {
    return this.messagesService.getConversation(user.id, messageId);
  }

  @Get('agency-messages')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN_AGENCE)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Récupérer les messages envoyés à l\'agence de l\'administrateur connecté' })
  @ApiResponse({ status: 200, description: 'Liste des messages de l\'agence.' })
  @ApiResponse({ status: 401, description: 'Non autorisé.' })
  @ApiResponse({ status: 403, description: 'Accès interdit.' })
  async getAgencyMessages(@CurrentUser() user: User) {
    // L\'ID de l\'agence sera récupéré via l\'utilisateur admin agence
    return this.messagesService.findMessagesForAgencyAdmin(user.id);
  }

  @Get('super-admin-messages')
  @UseGuards(JwtAuthGuard, SuperAdminGuard)
  @Roles(Role.SUPER_ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Récupérer tous les messages pour le super administrateur' })
  @ApiResponse({ status: 200, description: 'Liste des messages du super administrateur.' })
  @ApiResponse({ status: 401, description: 'Non autorisé.' })
  @ApiResponse({ status: 403, description: 'Accès interdit.' })
  async getSuperAdminMessages(@CurrentUser() user: User) {
    return this.messagesService.findMessagesForSuperAdmin(user.id);
  }

  @Get('unread/count')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Récupérer le nombre de messages non lus' })
  @ApiResponse({ status: 200, description: 'Nombre de messages non lus.' })
  @ApiResponse({ status: 401, description: 'Non autorisé.' })
  async getUnreadCount(@CurrentUser() user: User) {
    const count = await this.messagesService.getUnreadCount(user.id);
    return { count };
  }

  @Put(':id/mark-read')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Marquer un message comme lu' })
  @ApiParam({ name: 'id', description: 'ID du message à marquer comme lu' })
  @ApiResponse({ status: 200, description: 'Message marqué comme lu.' })
  @ApiResponse({ status: 401, description: 'Non autorisé.' })
  @ApiResponse({ status: 403, description: 'Accès interdit.' })
  @ApiResponse({ status: 404, description: 'Message non trouvé.' })
  async markAsRead(@Param('id') messageId: string, @CurrentUser() user: User) {
    await this.messagesService.markAsRead(messageId, user.id);
    return { message: 'Message marqué comme lu.' };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Supprimer un message' })
  @ApiParam({ name: 'id', description: 'ID du message à supprimer' })
  @ApiResponse({ status: 200, description: 'Message supprimé avec succès.' })
  @ApiResponse({ status: 401, description: 'Non autorisé.' })
  @ApiResponse({ status: 403, description: 'Accès interdit.' })
  @ApiResponse({ status: 404, description: 'Message non trouvé.' })
  async deleteMessage(@Param('id') messageId: string, @CurrentUser() user: User) {
    await this.messagesService.deleteMessage(messageId, user);
    return { message: 'Message supprimé avec succès.' };
  }
} 