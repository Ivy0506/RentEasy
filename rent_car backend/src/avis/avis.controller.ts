import { Controller, Get, Post, Body, Param, Delete, UseGuards, Request, ForbiddenException, Put } from '@nestjs/common';
import { AvisService } from './avis.service';
import { CreateAvisDto } from './dtos/create-avis.dto';
import { UpdateAvisDto } from './dtos/update-avis.dto';
import { ApiOperation, ApiResponse, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { RolesGuard } from 'src/roles/roles.guard';
import { Roles } from 'src/roles/roles.decorator';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { User } from 'src/users/entities/user.entity';
import { Role } from 'src/roles/roles.enum';

@ApiTags('Avis')
@Controller('avis')
export class AvisController {
  constructor(private readonly avisService: AvisService) { }

  // Client: Créer un avis
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Client: Créer un avis' })
  @ApiResponse({ status: 201, description: 'Avis créé' })
  async ajouterAvis(@CurrentUser() user: User, @Body() createAvisDto: CreateAvisDto) {
    return this.avisService.ajouterAvisClient(user, createAvisDto);
  }

  // Client: Voir ses propres avis
  @Get('me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Client: Voir ses propres avis' })
  async getMyAvis(@CurrentUser() user: User) {
    return this.avisService.getAvisByClient(user.id);
  }

  // Client: Supprimer son propre avis
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Client: Supprimer son propre avis' })
  async deleteMyAvis(@CurrentUser() user: User, @Param('id') id: string) {
    return this.avisService.deleteAvisClient(user.id, +id);
  }

  // Admin agence & Super admin: Voir tous les avis
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Voir tous les avis' })
  async getAllAvis() {
    return this.avisService.getAllAvis();
  }

  @Get('agence')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN_AGENCE)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Voir les avis des véhicules de mon agence' })
  @ApiResponse({ status: 200, description: 'Liste des avis des véhicules de l\'agence' })
  @ApiResponse({ status: 403, description: 'Accès refusé' })
  async getAgenceAvis(@CurrentUser() user: User) {
    return this.avisService.getAgenceAvis(user.id);
  }

  // Admin agence & Super admin: Supprimer n'importe quel avis
  @Delete('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN_AGENCE, Role.SUPER_ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Admin/SuperAdmin: Supprimer un avis' })
  async deleteAnyAvis(@Param('id') id: string) {
    return this.avisService.deleteAvisAdmin(+id);
  }

  // Récupérer un avis spécifique par ID
  @Get(':id')
  async getAvisById(@Param('id') id: string) {
    return this.avisService.getAllAvis();
  }
}
