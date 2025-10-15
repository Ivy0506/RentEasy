// src/agence/agence.controller.ts

import { Controller, Get, Post, Put, Delete, Body, Param, Req, UseGuards, BadRequestException, UseInterceptors, UploadedFile } from '@nestjs/common';
import { AgenceService } from './agence.service';
import { Agence } from './entities/agence.entity';
import { UpdateAgenceDto } from './dtos/update-agence.dto';
import { CreateAgenceDto } from './dtos/create-agence.dto';
import { Request } from 'express';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiParam, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { Role } from 'src/roles/roles.enum';
import { Roles } from 'src/roles/roles.decorator';
import { RolesGuard } from 'src/roles/roles.guard';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { User } from 'src/users/entities/user.entity';
import { SuperAdminGuard } from 'src/roles/super-admin.guard';
import { SuperAdminOnly } from 'src/roles/super-admin.decorator';
import { Public } from 'src/common/decorators/public.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { FileUploadService } from 'src/common/services/file-upload.service';
import { diskStorage } from 'multer';
import { extname } from 'path';

@ApiTags('Agences')
@Controller('agence')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class AgenceController {
  constructor(
    private readonly agenceService: AgenceService,
    private readonly fileUploadService: FileUploadService
  ) { }

  @Get('my/agency')
  @Roles(Role.ADMIN_AGENCE)
  @ApiOperation({ summary: 'Récupérer l\'agence de l\'utilisateur connecté (admin agence uniquement)' })
  @ApiResponse({ status: 200, description: 'Retourne l\'agence de l\'utilisateur' })
  @ApiResponse({ status: 401, description: 'Non autorisé' })
  @ApiResponse({ status: 403, description: 'Accès interdit' })
  @ApiResponse({ status: 404, description: 'Agence non trouvée' })
  async getMyAgency(@CurrentUser() user: User): Promise<Agence[]> {
    return this.agenceService.findAll(user.id);
  }

  @Get('dashboard/stats')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
  @ApiOperation({ summary: 'Récupérer les statistiques des agences (selon le rôle de l\'utilisateur)' })
  @ApiResponse({ status: 200, description: 'Retourne les statistiques des agences' })
  @ApiResponse({ status: 401, description: 'Non autorisé' })
  @ApiResponse({ status: 403, description: 'Accès interdit' })
  async getAgenceStats(@CurrentUser() user: User) {
    return this.agenceService.getAgenceStats(user.id);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Récupérer toutes les agences' })
  @ApiResponse({ status: 200, description: 'Retourne toutes les agences' })
  async findAll(): Promise<Agence[]> {
    return this.agenceService.findAllPublic();
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Récupérer une agence par ID' })
  @ApiParam({ name: 'id', type: 'string', description: 'ID de l\'agence' })
  @ApiResponse({ status: 200, description: 'Retourne l\'agence demandée' })
  @ApiResponse({ status: 404, description: 'Agence non trouvée' })
  async findOne(@Param('id') id: string): Promise<Agence> {
    return this.agenceService.findOnePublic(id);
  }

  @Post()
  @UseGuards(SuperAdminGuard)
  @SuperAdminOnly()
  @ApiOperation({ summary: 'Créer une nouvelle agence (Super Admin uniquement)' })
  @ApiResponse({ status: 201, description: 'L\'agence a été créée avec succès' })
  @ApiResponse({ status: 400, description: 'Données invalides' })
  @ApiResponse({ status: 401, description: 'Non autorisé' })
  @ApiResponse({ status: 403, description: 'Accès interdit - Réservé au Super Admin' })
  async create(
    @Body() createAgenceDto: CreateAgenceDto,
    @CurrentUser() user: User
  ): Promise<Agence> {
    return this.agenceService.create(createAgenceDto, user.id);
  }

  @Put(':id')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
  @ApiOperation({ summary: 'Mettre à jour une agence' })
  @ApiParam({ name: 'id', type: 'string', description: 'ID de l\'agence' })
  @ApiResponse({ status: 200, description: 'L\'agence a été mise à jour avec succès' })
  @ApiResponse({ status: 400, description: 'Données invalides' })
  @ApiResponse({ status: 401, description: 'Non autorisé' })
  @ApiResponse({ status: 403, description: 'Accès interdit' })
  @ApiResponse({ status: 404, description: 'Agence non trouvée' })
  async update(
    @Param('id') id: string,
    @Body() updateAgenceDto: UpdateAgenceDto,
    @CurrentUser() user: User
  ): Promise<Agence> {
    return this.agenceService.update(id, updateAgenceDto, user.id);
  }

  @Delete(':id')
  @UseGuards(SuperAdminGuard)
  @SuperAdminOnly()
  @ApiOperation({ summary: 'Supprimer une agence (Super Admin uniquement)' })
  @ApiParam({ name: 'id', type: 'string', description: 'ID de l\'agence' })
  @ApiResponse({ status: 200, description: 'L\'agence a été supprimée avec succès' })
  @ApiResponse({ status: 401, description: 'Non autorisé' })
  @ApiResponse({ status: 403, description: 'Accès interdit - Réservé au Super Admin' })
  @ApiResponse({ status: 404, description: 'Agence non trouvée' })
  async delete(
    @Param('id') id: string,
    @CurrentUser() user: User
  ): Promise<{ message: string }> {
    return this.agenceService.delete(id, user.id);
  }

  @Post(':id/upload-image')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Télécharger une image pour une agence' })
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
  @ApiResponse({ status: 400, description: 'Format d\'image non valide ou agence introuvable' })
  @ApiResponse({ status: 401, description: 'Non autorisé' })
  @ApiResponse({ status: 403, description: 'Accès interdit' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads/agences',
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
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: User
  ) {
    if (!file) {
      throw new BadRequestException('Aucun fichier n\'a été téléchargé');
    }

    const agence = await this.agenceService.findOne(id);
    if (!agence) {
      throw new BadRequestException(`Agence avec l'ID ${id} non trouvée`);
    }

    // Check permissions (must be admin of the agency or super admin)
    if (user.role !== Role.SUPER_ADMIN && agence.adminAgence.id !== user.id) {
      throw new BadRequestException('Vous n\'êtes pas autorisé à modifier cette agence');
    }

    // Create image URL
    const imageUrl = `/uploads/agences/${file.filename}`;

    // Update agency with new image URL
    await this.agenceService.update(id, { image: imageUrl }, user.id);

    return {
      success: true,
      message: 'Image téléchargée avec succès',
      imageUrl
    };
  }
}
