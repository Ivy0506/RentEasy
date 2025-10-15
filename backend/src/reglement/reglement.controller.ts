import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { ReglementService } from './reglement.service';
import { CreateReglementDto } from './dto/create-reglement.dto';
import { UpdateReglementDto } from './dto/update-reglement.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { RolesGuard } from 'src/roles/roles.guard';
import { Roles } from 'src/roles/roles.decorator';
import { Role } from 'src/roles/roles.enum';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { User } from 'src/users/entities/user.entity';
import { Public } from 'src/common/decorators/public.decorator';

@ApiTags('reglements')
@Controller('reglements')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReglementController {
  constructor(private readonly reglementService: ReglementService) { }

  @Post()
  @Roles(Role.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Créer un nouveau paiement' })
  @ApiResponse({ status: 201, description: 'Paiement créé avec succès' })
  @ApiResponse({ status: 400, description: 'Requête invalide' })
  create(
    @Body() createReglementDto: CreateReglementDto,
    @CurrentUser() user: User
  ) {
    return this.reglementService.create(createReglementDto, user.id);
  }

  @Get()
  @Roles(Role.SUPER_ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Récupérer tous les paiements (admin uniquement)' })
  findAll() {
    return this.reglementService.findAll();
  }

  @Get('client')
  @Roles(Role.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Récupérer les paiements du client connecté' })
  findClientReglements(@CurrentUser() user: User) {
    return this.reglementService.findClientReglements(user.id);
  }

  @Get('agence')
  @Roles(Role.ADMIN_AGENCE)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Récupérer les paiements de l\'agence (admin agence uniquement)' })
  findAgenceReglements(@CurrentUser() user: User) {
    return this.reglementService.findAgenceReglements(user.id);
  }

  @Get(':id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Récupérer un paiement par ID' })
  @ApiParam({ name: 'id', description: 'ID du paiement' })
  findOne(@Param('id') id: string, @CurrentUser() user: User) {
    return this.reglementService.findOneWithAccess(+id, user.id);
  }

  @Patch(':id')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Mettre à jour un paiement (admin uniquement)' })
  @ApiParam({ name: 'id', description: 'ID du paiement' })
  update(
    @Param('id') id: string,
    @Body() updateReglementDto: UpdateReglementDto,
    @CurrentUser() user: User
  ) {
    return this.reglementService.updateWithAccess(+id, updateReglementDto, user.id);
  }

  @Delete(':id')
  @Roles(Role.SUPER_ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Supprimer un paiement (super admin uniquement)' })
  @ApiParam({ name: 'id', description: 'ID du paiement' })
  remove(@Param('id') id: string) {
    return this.reglementService.remove(+id);
  }

  @Patch(':id/effectuer')
  @Roles(Role.ADMIN_AGENCE, Role.SUPER_ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Effectuer un paiement en attente (admin agence uniquement)' })
  @ApiParam({ name: 'id', description: 'ID du paiement' })
  effectuerPaiement(
    @Param('id') id: string,
    @CurrentUser() user: User
  ) {
    return this.reglementService.effectuerPaiement(+id, user.id);
  }
}
