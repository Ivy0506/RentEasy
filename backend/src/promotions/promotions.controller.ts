import { Controller, Get, Post, Patch, Param, Body, Delete, UseGuards, ParseIntPipe, Query } from '@nestjs/common';
import { PromotionService } from './promotions.service';
import { CreatePromotionDto } from './dto/create-promotions.dto';
import { UpdatePromotionDto } from './dto/update-promotions.dto';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { RolesGuard } from 'src/roles/roles.guard';
import { Roles } from 'src/roles/roles.decorator';
import { Role } from 'src/roles/roles.enum';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiBody, ApiQuery } from '@nestjs/swagger';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { User } from 'src/users/entities/user.entity';
import { Public } from 'src/common/decorators/public.decorator';
import { Promotion } from './entites/promotions.entity';

@ApiTags('Promotions')
@Controller('promotions')
export class PromotionController {
  constructor(private readonly promotionService: PromotionService) { }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Créer une nouvelle promotion' })
  @ApiResponse({
    status: 201,
    description: 'Promotion créée avec succès',
    type: Promotion,
    schema: {
      example: {
        id: 1,
        pourcentage: 15,
        disponibilite: true,
        status: 'actif',
        createdAt: '2023-05-15T10:00:00.000Z',
        updatedAt: '2023-05-15T10:00:00.000Z',
        vehicule: {
          id: 5,
          tarifJournalier: 100
        },
        prixOriginal: 100,
        prixReduit: 85
      }
    }
  })
  @ApiResponse({ status: 403, description: 'Accès interdit - Réservé aux administrateurs' })
  async creerPromo(
    @Body() createPromotionDto: CreatePromotionDto,
    @CurrentUser() user: User
  ) {
    // Pour un admin d'agence, utiliser son ID
    if (user.role === Role.ADMIN_AGENCE) {
      createPromotionDto.adminAgenceId = user.id;
    }
    return await this.promotionService.creerPromo(createPromotionDto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Modifier une promotion' })
  @ApiParam({ name: 'id', description: 'ID de la promotion' })
  @ApiResponse({ status: 200, description: 'Promotion modifiée avec succès', type: Promotion })
  @ApiResponse({ status: 403, description: 'Accès interdit - Réservé aux administrateurs' })
  @ApiResponse({ status: 404, description: 'Promotion non trouvée' })
  async modifierPromo(
    @Param('id', ParseIntPipe) id: number,
    @Body() updatePromotionDto: UpdatePromotionDto,
    @CurrentUser() user: User
  ) {
    // Pour un admin d'agence, vérifier s'il a le droit de modifier cette promotion
    if (user.role === Role.ADMIN_AGENCE) {
      return await this.promotionService.modifierPromoForAgence(id, updatePromotionDto, user.id);
    }
    return await this.promotionService.modifierPromo(id, updatePromotionDto);
  }

  @Patch(':id/archive')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Archiver une promotion' })
  @ApiParam({ name: 'id', description: 'ID de la promotion' })
  @ApiResponse({ status: 200, description: 'Promotion archivée avec succès', type: Promotion })
  @ApiResponse({ status: 403, description: 'Accès interdit - Réservé aux administrateurs' })
  @ApiResponse({ status: 404, description: 'Promotion non trouvée' })
  async archiverPromo(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: User
  ) {
    // Pour un admin d'agence, vérifier s'il a le droit d'archiver cette promotion
    if (user.role === Role.ADMIN_AGENCE) {
      return await this.promotionService.archiverPromoForAgence(id, user.id);
    }
    return await this.promotionService.archiverPromo(id);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Récupérer toutes les promotions actives' })
  @ApiResponse({ status: 200, description: 'Liste de toutes les promotions', type: [Promotion] })
  async findAll() {
    return await this.promotionService.findAll();
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Récupérer une promotion par ID' })
  @ApiParam({ name: 'id', description: 'ID de la promotion' })
  @ApiResponse({
    status: 200,
    description: 'Détails de la promotion',
    type: Promotion,
    schema: {
      example: {
        id: 1,
        pourcentage: 15,
        disponibilite: true,
        status: 'actif',
        createdAt: '2023-05-15T10:00:00.000Z',
        updatedAt: '2023-05-15T10:00:00.000Z',
        vehicule: {
          id: 5,
          tarifJournalier: 100,
          marque: 'Toyota',
          modele: 'Corolla',
          // ... autres propriétés du véhicule
        },
        adminAgence: {
          id: '0936ea16-4ba1-4f81-a1fc-6801f3ba5a43',
          prenom: 'Admin',
          nom: 'Agence',
          // ... autres propriétés de l'admin (sans le mot de passe)
        },
        prixOriginal: 100,
        prixReduit: 85
      }
    }
  })
  @ApiResponse({ status: 404, description: 'Promotion non trouvée' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return await this.promotionService.findOne(id);
  }

  @Get('vehicule/:vehiculeId')
  @Public()
  @ApiOperation({ summary: 'Récupérer les détails d\'un véhicule avec les informations de promotion' })
  @ApiParam({ name: 'vehiculeId', description: 'ID du véhicule' })
  @ApiResponse({ status: 200, description: 'Détails du véhicule avec promotion' })
  @ApiResponse({ status: 404, description: 'Véhicule non trouvé' })
  async getVehiculeWithPromotion(@Param('vehiculeId', ParseIntPipe) vehiculeId: number) {
    return await this.promotionService.getVehiculeWithPromotionDetails(vehiculeId);
  }

  @Get('vehicules/with-promotions')
  @Public()
  @ApiOperation({ summary: 'Récupérer tous les véhicules avec leurs informations de promotion' })
  @ApiResponse({ status: 200, description: 'Liste des véhicules avec leurs promotions' })
  async getAllVehiculesWithPromotions() {
    return await this.promotionService.getAllVehiculesWithPromotions();
  }

  @Get('vehicules/active-promotions')
  @Public()
  @ApiOperation({ summary: 'Récupérer tous les véhicules avec des promotions actives' })
  @ApiResponse({ status: 200, description: 'Liste des véhicules avec promotions actives' })
  async getVehiculesWithActivePromotions() {
    return await this.promotionService.getVehiculesWithActivePromotions();
  }

  @Get('vehicules/discount-range')
  @Public()
  @ApiOperation({ summary: 'Récupérer les véhicules avec des promotions dans une fourchette de réduction' })
  @ApiQuery({ name: 'minDiscount', required: false, description: 'Pourcentage minimum de réduction' })
  @ApiQuery({ name: 'maxDiscount', required: false, description: 'Pourcentage maximum de réduction' })
  async getVehiculesByDiscountRange(
    @Query('minDiscount') minDiscount?: number,
    @Query('maxDiscount') maxDiscount?: number
  ) {
    return await this.promotionService.getVehiculesByDiscountRange(minDiscount, maxDiscount);
  }

  @Get('vehicules/best-deals')
  @Public()
  @ApiOperation({ summary: 'Récupérer les meilleures offres (véhicules avec les plus grandes réductions)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Nombre maximum de résultats' })
  async getBestDeals(@Query('limit') limit?: number) {
    return await this.promotionService.getBestDeals(limit);
  }

  @Delete('vehicule/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Supprimer une promotion par ID de véhicule' })
  @ApiParam({ name: 'id', description: 'ID de la promotion' })
  @ApiResponse({ status: 200, description: 'Promotion supprimée avec succès' })
  @ApiResponse({ status: 404, description: 'Promotion non trouvée' })
  async deletePromotion(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: User) {
    return await this.promotionService.deletePromotion(id, user);
  }

  @Get('vehicule/:vehiculeId/all')
  @Public()
  @ApiOperation({ summary: 'Récupérer toutes les promotions pour un véhicule' })
  @ApiParam({ name: 'vehiculeId', description: 'ID du véhicule' })
  @ApiResponse({ status: 200, description: 'Liste des promotions pour le véhicule', type: [Promotion] })
  async getAllPromotionsForVehicule(@Param('vehiculeId', ParseIntPipe) vehiculeId: number) {
    return await this.promotionService.getAllPromotionsForVehicule(vehiculeId);
  }
}
