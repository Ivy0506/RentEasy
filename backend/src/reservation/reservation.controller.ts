import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req, ParseIntPipe } from '@nestjs/common';
import { ReservationService } from './reservation.service';
import { CreateReservationDto } from './dto/create-reservation.dto';

import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from 'src/roles/roles.decorator';
import { RolesGuard } from 'src/roles/roles.guard';
import { UpdateReservationDto } from './dto/update-reservation.dto';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { User } from 'src/users/entities/user.entity';
import { Role } from 'src/roles/roles.enum';
import { Public } from 'src/common/decorators/public.decorator';

@ApiTags('Réservations') // Catégorie dans Swagger
@Controller('reservations')
export class ReservationController {
  constructor(private readonly reservationService: ReservationService) { }

  @Post()
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Créer une nouvelle réservation avec options additionnelles' })
  @ApiResponse({ status: 201, description: 'Réservation créée avec succès.' })
  @ApiResponse({ status: 400, description: 'Données invalides' })
  @ApiResponse({ status: 404, description: 'Véhicule, option ou client non trouvé.' })
  create(@CurrentUser() user: User, @Body() createReservationDto: CreateReservationDto) {
    console.log('Utilisateur authentifié:', user);
    return this.reservationService.addReservation(user.id, createReservationDto);
  }

  @Get()
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Récupérer les réservations selon le rôle de l\'utilisateur, avec détails des options' })
  @ApiResponse({ status: 200, description: 'Liste des réservations avec leurs options selon le niveau d\'accès de l\'utilisateur' })
  findAllByUserRole(@CurrentUser() user: User) {
    return this.reservationService.findAllByUserRole(user.id);
  }

  @Get('me')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Récupérer mes réservations avec options (client)' })
  @ApiResponse({ status: 200, description: 'Liste des réservations et options de l\'utilisateur connecté' })
  findMyReservations(@CurrentUser() user: User) {
    return this.reservationService.findReservationsByClient(user.id);
  }

  @Get('agence')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN_AGENCE)
  @ApiOperation({ summary: 'Récupérer les réservations de mon agence avec options (admin agence)' })
  @ApiResponse({ status: 200, description: 'Liste des réservations et options de l\'agence' })
  @ApiResponse({ status: 403, description: 'Accès refusé' })
  async findAgenceReservations(@CurrentUser() user: User) {
    return this.reservationService.findAllByUserRole(user.id);
  }

  @Get('agence/clients')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN_AGENCE)
  @ApiOperation({ summary: 'Récupérer les clients ayant effectué des réservations dans mon agence' })
  @ApiResponse({ status: 200, description: 'Liste des clients de l\'agence' })
  @ApiResponse({ status: 403, description: 'Accès refusé' })
  async getAgenceClients(@CurrentUser() user: User) {
    return this.reservationService.getAgenceClients(user.id);
  }

  @Get('all')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Récupérer toutes les réservations avec options (super admin uniquement)' })
  @ApiResponse({ status: 200, description: 'Liste de toutes les réservations et leurs options' })
  @ApiResponse({ status: 403, description: 'Accès refusé' })
  findAll() {
    return this.reservationService.findAll();
  }

  @Get(':id')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Récupérer une réservation par ID avec options et vérification des droits d\'accès' })
  @ApiResponse({ status: 200, description: 'Détails de la réservation incluant les options' })
  @ApiResponse({ status: 403, description: 'Accès refusé' })
  @ApiResponse({ status: 404, description: 'Réservation non trouvée' })
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: User) {
    return this.reservationService.findOneWithAccess(id, user.id);
  }

  @Delete(':id')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
  @ApiOperation({ summary: 'Supprimer une réservation' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Réservation supprimée avec succès' })
  @ApiResponse({ status: 403, description: 'Accès refusé' })
  @ApiResponse({ status: 404, description: 'Réservation non trouvée' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.reservationService.remove(id);
  }

  @Get(':id/tarif')
  @Public()
  @ApiOperation({ summary: 'Calculer le tarif d\'une réservation' })
  @ApiResponse({ status: 200, description: 'Tarif calculé avec succès' })
  @ApiResponse({ status: 404, description: 'Réservation non trouvée' })
  calculerTarif(@Param('id', ParseIntPipe) id: number) {
    return this.reservationService.calculerTarif(id);
  }

  @Patch(':id/status')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
  @ApiOperation({ summary: 'Changer le statut d\'une réservation' })
  @ApiResponse({ status: 200, description: 'Statut mis à jour avec succès' })
  @ApiResponse({ status: 403, description: 'Accès refusé' })
  @ApiResponse({ status: 404, description: 'Réservation non trouvée' })
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateReservationDto,
    @CurrentUser() user: User
  ) {
    // Vérifier d'abord si l'utilisateur a le droit d'accéder à cette réservation
    await this.reservationService.findOneWithAccess(id, user.id);
    return this.reservationService.updateStatus(id, dto.statut);
  }
}
