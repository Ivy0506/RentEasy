import { Controller, Get, Post, Body, Param, ParseIntPipe, Put, Delete, Query, UseGuards, Request, UseInterceptors, UploadedFile, BadRequestException, NotFoundException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiConsumes, ApiBody, ApiParam } from '@nestjs/swagger';
import { VehiculeService } from './vehicule.service';
import { CreateVehicleDto } from './dto/create-vehicule.dto';
import { Public } from 'src/common/decorators/public.decorator';
import { UpdateVehicleDto } from './dto/update-vehicule.dto';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { User } from 'src/users/entities/user.entity';
import { Role } from 'src/roles/roles.enum';
import { Roles } from 'src/roles/roles.decorator';
import { RolesGuard } from 'src/roles/roles.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { FileUploadService } from 'src/common/services/file-upload.service';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { ModeleMarqueDto } from './dto/modele-marque.dto';
import { SearchVehiculesDto } from './dto/search-vehicules.dto';
import { PromotionService } from '../promotions/promotions.service';

@ApiTags('Véhicules') // Catégorie Swagger
@Controller('vehicules')  // Reverted back to 'vehicules'
export class VehiculeController {
  constructor(
    private readonly vehicleService: VehiculeService,
    private readonly fileUploadService: FileUploadService,
    private readonly promotionService: PromotionService
  ) { }

  @Get('categories')
  @Public()
  getCategories() {
    return this.vehicleService.findCategories();
  }

  @Get('marques')
  @Public()
  getMarques() {
    return this.vehicleService.findMarques();
  }

  @Get('modeles')
  @Public()
  getModeles() {
    return this.vehicleService.findModeles();
  }

  @Get('modeles-marques')
  @Public()
  @ApiOperation({ summary: 'Récupérer tous les modèles avec leur marque associée' })
  @ApiResponse({
    status: 200,
    description: 'Liste des modèles avec leur marque associée',
    type: [ModeleMarqueDto]
  })
  getModelesWithMarques() {
    return this.vehicleService.findModelesWithMarques();
  }

  @Get('modeles/marque/:marque')
  @Public()
  @ApiOperation({ summary: 'Récupérer tous les modèles d\'une marque spécifique' })
  getModelesByMarque(@Param('marque', ParseIntPipe) marqueId: number) {
    return this.vehicleService.findModelesByMarque(marqueId);
  }

  @Get('categorie/:categorieId')
  @Public()
  @ApiOperation({ summary: 'Récupérer tous les véhicules d\'une catégorie spécifique' })
  @ApiParam({ name: 'categorieId', description: 'ID de la catégorie', type: 'number' })
  @ApiResponse({ status: 200, description: 'Liste des véhicules de la catégorie' })
  @ApiResponse({ status: 404, description: 'Catégorie non trouvée' })
  findByCategorie(@Param('categorieId', ParseIntPipe) categorieId: number) {
    return this.vehicleService.findByCategorie(categorieId);
  }

  @Get('couleurs')
  @Public()
  getCouleurs() {
    return this.vehicleService.findCouleurs();
  }

  @Get('agence/:agenceId')
  @Public()
  @ApiOperation({ summary: 'Récupérer tous les véhicules d\'une agence' })
  findByAgence(@Param('agenceId') agenceId: string) {
    return this.vehicleService.findByAgence(agenceId);
  }

  @Get('my/vehicles')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Récupérer les véhicules de l\'agence de l\'utilisateur connecté' })
  findMyVehicles(@CurrentUser() user: User) {
    return this.vehicleService.findAll(undefined, user.id);
  }

  @Post()
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Créer un nouveau véhicule' })
  @ApiResponse({ status: 201, description: 'Véhicule créé avec succès' })
  @ApiResponse({ status: 400, description: 'Données invalides' })
  @ApiResponse({ status: 401, description: 'Non autorisé' })
  @ApiResponse({ status: 403, description: 'Accès interdit' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
  create(@Body() createVehicleDto: CreateVehicleDto, @CurrentUser() user: User) {
    return this.vehicleService.create(createVehicleDto, user.id);
  }

  @Post(':id/upload-image')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Télécharger une image pour un véhicule' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Image file (jpg, jpeg, png, gif)',
        },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Image téléchargée avec succès' })
  @ApiResponse({ status: 400, description: 'Format d\'image non valide ou véhicule introuvable' })
  @ApiResponse({ status: 401, description: 'Non autorisé' })
  @ApiResponse({ status: 403, description: 'Accès interdit' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads/vehicules',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = extname(file.originalname);
        cb(null, `${uniqueSuffix}${ext}`);
      },
    }),
    fileFilter: (req, file, cb) => {
      if (!file.originalname.match(/\.(jpg|jpeg|png|gif)$/)) {
        return cb(new Error('Only image files are allowed!'), false);
      }
      cb(null, true);
    },
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB
    },
  }))
  async uploadImage(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: User
  ) {
    if (!file) {
      throw new BadRequestException('Aucun fichier n\'a été téléchargé');
    }

    const vehicle = await this.vehicleService.findOne(id);
    if (!vehicle) {
      throw new NotFoundException(`Véhicule avec l'ID ${id} non trouvé`);
    }

    // Check permissions (must be admin of the agency or super admin)
    if (user.role !== Role.SUPER_ADMIN &&
      (!vehicle.agence || vehicle.agence.adminAgence.id !== user.id)) {
      throw new BadRequestException('Vous n\'êtes pas autorisé à modifier ce véhicule');
    }

    // Create image URL
    const imageUrl = `/uploads/vehicules/${file.filename}`;

    // Update vehicle with new image URL
    await this.vehicleService.updateImage(id, imageUrl, user.id);

    return {
      success: true,
      message: 'Image téléchargée avec succès',
      imageUrl
    };
  }

  @Put(':id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Mettre à jour un véhicule' })
  @ApiResponse({ status: 200, description: 'Véhicule mis à jour avec succès' })
  @ApiResponse({ status: 400, description: 'Données invalides' })
  @ApiResponse({ status: 401, description: 'Non autorisé' })
  @ApiResponse({ status: 403, description: 'Accès interdit' })
  @ApiResponse({ status: 404, description: 'Véhicule non trouvé' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
  update(@Param('id', ParseIntPipe) id: number, @Body() updateVehicleDto: UpdateVehicleDto, @CurrentUser() user: User) {
    return this.vehicleService.update(id, updateVehicleDto, user.id);
  }

  @Delete(':id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Supprimer un véhicule' })
  @ApiResponse({ status: 200, description: 'Véhicule supprimé avec succès' })
  @ApiResponse({ status: 401, description: 'Non autorisé' })
  @ApiResponse({ status: 403, description: 'Accès interdit' })
  @ApiResponse({ status: 404, description: 'Véhicule non trouvé' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: User) {
    return this.vehicleService.remove(id, user.id);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Récupérer tous les véhicules' })
  @ApiQuery({ name: 'agenceId', required: false, description: 'ID de l\'agence pour filtrer les véhicules' })
  findAll(@Query('agenceId') agenceId?: string) {
    return this.vehicleService.findAll(agenceId);
  }

  @Get('recherche')
  @Public()
  @ApiOperation({ summary: 'Rechercher des véhicules disponibles' })
  @ApiResponse({ status: 200, description: 'Liste des véhicules disponibles' })
  async rechercherVehiculesDisponibles(
    @Query() searchParams: SearchVehiculesDto,
  ) {
    // Validate dates
    const startDate = new Date(searchParams.dateDebut);
    const endDate = new Date(searchParams.dateFin);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      throw new BadRequestException('Format de date invalide. Utilisez le format YYYY-MM-DD');
    }

    return this.vehicleService.rechercherVehiculesDisponibles(
      startDate,
      endDate,
      searchParams.agenceId,
    );
  }

  @Get(':id/promotion')
  @Public()
  @ApiOperation({ summary: 'Récupérer les détails de promotion pour un véhicule' })
  @ApiParam({ name: 'id', description: 'ID du véhicule' })
  @ApiResponse({ status: 200, description: 'Détails du véhicule avec promotion' })
  @ApiResponse({ status: 404, description: 'Véhicule non trouvé' })
  async getVehiculePromotion(@Param('id', ParseIntPipe) id: number) {
    return await this.promotionService.getVehiculeWithPromotionDetails(id);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Récupérer un véhicule par ID' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.vehicleService.findOne(id);
  }
}
