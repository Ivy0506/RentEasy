import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { MarqueService } from './marque.service';
import { CreateMarqueDto } from './dto/create-marque.dto';
import { UpdateMarqueDto } from './dto/update-marque.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../roles/roles.guard';
import { Roles } from '../../roles/roles.decorator';
import { Role } from '../../roles/roles.enum';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Marques')
@Controller('marques')
export class MarqueController {
    constructor(private readonly marqueService: MarqueService) { }

    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Créer une nouvelle marque (Admin uniquement)' })
    @ApiResponse({ status: 201, description: 'Marque créée avec succès' })
    @ApiResponse({ status: 401, description: 'Non autorisé' })
    @ApiResponse({ status: 403, description: 'Accès interdit - Réservé aux administrateurs' })
    create(@Body() createMarqueDto: CreateMarqueDto) {
        return this.marqueService.create(createMarqueDto);
    }

    @Get()
    @Public()
    @ApiOperation({ summary: 'Récupérer toutes les marques' })
    @ApiResponse({ status: 200, description: 'Liste des marques' })
    findAll() {
        return this.marqueService.findAll();
    }

    @Get(':id')
    @Public()
    @ApiOperation({ summary: 'Récupérer une marque par ID' })
    @ApiResponse({ status: 200, description: 'Retourne la marque demandée' })
    @ApiResponse({ status: 404, description: 'Marque non trouvée' })
    findOne(@Param('id') id: string) {
        return this.marqueService.findOne(+id);
    }

    @Patch(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Mettre à jour une marque (Admin uniquement)' })
    @ApiResponse({ status: 200, description: 'Marque mise à jour avec succès' })
    @ApiResponse({ status: 401, description: 'Non autorisé' })
    @ApiResponse({ status: 403, description: 'Accès interdit - Réservé aux administrateurs' })
    @ApiResponse({ status: 404, description: 'Marque non trouvée' })
    update(@Param('id') id: string, @Body() updateMarqueDto: UpdateMarqueDto) {
        return this.marqueService.update(+id, updateMarqueDto);
    }

    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Supprimer une marque (Admin uniquement)' })
    @ApiResponse({ status: 200, description: 'Marque supprimée avec succès' })
    @ApiResponse({ status: 401, description: 'Non autorisé' })
    @ApiResponse({ status: 403, description: 'Accès interdit - Réservé aux administrateurs' })
    @ApiResponse({ status: 404, description: 'Marque non trouvée' })
    remove(@Param('id') id: string) {
        return this.marqueService.remove(+id);
    }
} 