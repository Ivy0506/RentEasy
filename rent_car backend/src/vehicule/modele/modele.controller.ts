import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { ModeleService } from './modele.service';
import { CreateModeleDto } from './dto/create-modele.dto';
import { UpdateModeleDto } from './dto/update-modele.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../roles/roles.guard';
import { Roles } from '../../roles/roles.decorator';
import { Role } from '../../roles/roles.enum';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Modèles')
@Controller('modeles')
export class ModeleController {
    constructor(private readonly modeleService: ModeleService) { }

    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Créer un nouveau modèle (Admin uniquement)' })
    @ApiResponse({ status: 201, description: 'Modèle créé avec succès' })
    @ApiResponse({ status: 401, description: 'Non autorisé' })
    @ApiResponse({ status: 403, description: 'Accès interdit - Réservé aux administrateurs' })
    create(@Body() createModeleDto: CreateModeleDto) {
        return this.modeleService.create(createModeleDto);
    }

    @Get()
    @Public()
    @ApiOperation({ summary: 'Récupérer tous les modèles' })
    @ApiResponse({ status: 200, description: 'Liste des modèles' })
    findAll() {
        return this.modeleService.findAll();
    }

    @Get('marque/:id')
    @Public()
    @ApiOperation({ summary: 'Récupérer tous les modèles d\'une marque spécifique' })
    @ApiParam({ name: 'id', description: 'ID de la marque', type: 'number' })
    @ApiResponse({ status: 200, description: 'Liste des modèles de la marque' })
    @ApiResponse({ status: 404, description: 'Marque non trouvée' })
    findAllByMarque(@Param('id') id: string) {
        return this.modeleService.findAllByMarque(+id);
    }

    @Get(':id')
    @Public()
    @ApiOperation({ summary: 'Récupérer un modèle par ID' })
    @ApiParam({ name: 'id', description: 'ID du modèle', type: 'number' })
    @ApiResponse({ status: 200, description: 'Retourne le modèle demandé' })
    @ApiResponse({ status: 404, description: 'Modèle non trouvé' })
    findOne(@Param('id') id: string) {
        return this.modeleService.findOne(+id);
    }

    @Patch(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Mettre à jour un modèle (Admin uniquement)' })
    @ApiParam({ name: 'id', description: 'ID du modèle', type: 'number' })
    @ApiResponse({ status: 200, description: 'Modèle mis à jour avec succès' })
    @ApiResponse({ status: 401, description: 'Non autorisé' })
    @ApiResponse({ status: 403, description: 'Accès interdit - Réservé aux administrateurs' })
    @ApiResponse({ status: 404, description: 'Modèle non trouvé' })
    update(@Param('id') id: string, @Body() updateModeleDto: UpdateModeleDto) {
        return this.modeleService.update(+id, updateModeleDto);
    }

    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Supprimer un modèle (Admin uniquement)' })
    @ApiParam({ name: 'id', description: 'ID du modèle', type: 'number' })
    @ApiResponse({ status: 200, description: 'Modèle supprimé avec succès' })
    @ApiResponse({ status: 401, description: 'Non autorisé' })
    @ApiResponse({ status: 403, description: 'Accès interdit - Réservé aux administrateurs' })
    @ApiResponse({ status: 404, description: 'Modèle non trouvé' })
    remove(@Param('id') id: string) {
        return this.modeleService.remove(+id);
    }
} 