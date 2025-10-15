import {
  Controller,
  Get,
  Put,
  Delete,
  Body,
  Param,
  InternalServerErrorException,
  Query,
  UseGuards,
  Request,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  Post,
  UseInterceptors,
  UploadedFile
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiConsumes, ApiBody } from "@nestjs/swagger";
import { User } from "../users/entities/user.entity";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { UsersService } from "../users/users.service";
import { Role } from "src/roles/roles.enum";
import { Roles } from "src/roles/roles.decorator";
import { RolesGuard } from "src/roles/roles.guard";
import { UpdateUserDto } from "./dtos/update-user.dto";
import { SuperAdminGuard } from "src/roles/super-admin.guard";
import { SuperAdminOnly } from "src/roles/super-admin.decorator";
import { FileInterceptor } from '@nestjs/platform-express';
import { FileUploadService } from 'src/common/services/file-upload.service';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { ChangePasswordDto } from "./dtos/change-password.dto";
import { Public } from "../common/decorators/public.decorator";

@ApiTags("Users")
@Controller("users")
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly fileUploadService: FileUploadService
  ) { }

  @ApiResponse({ status: 200, description: 'User profile', type: User })
  @ApiOperation({ summary: "Get current user profile" })
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard)
  @Get('profile')
  async getProfile(@CurrentUser() user: User) {
    // Fetch the latest user data from the database
    const updatedUser = await this.usersService.findOne(user.id);
    if (!updatedUser) {
      throw new NotFoundException(`User with ID ${user.id} not found`);
    }
    // Remove sensitive information
    const { motDePasse, ...result } = updatedUser;
    return result;
  }

  @ApiResponse({ status: 200, description: 'List of users', type: [User] })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Only super admin can access all users' })
  @ApiQuery({ name: 'role', required: false, enum: Role })
  @ApiOperation({ summary: "Get all users (Super Admin only)" })
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, SuperAdminGuard)
  @SuperAdminOnly()
  @Get()
  async findAll(@Query('role') role?: string, @Request() req?: any) {
    try {
      const users = await this.usersService.getAllUsers(role);

      return {
        success: true,
        message: 'Users retrieved successfully',
        data: users
      };
    } catch (error) {
      console.error('Controller error:', error);
      throw new InternalServerErrorException('Failed to retrieve users');
    }
  }

  @ApiResponse({ status: 200, description: 'List of clients for the agency', type: [User] })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Only agency admin can access their agency clients' })
  @ApiOperation({ summary: "Get all clients for the agency (Agency Admin only)" })
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN_AGENCE)
  @Get('agence/clients')
  async getAgencyClients(@CurrentUser() user: User) {
    try {
      if (!user.agenceId) {
        throw new ForbiddenException('Aucune agence associée à cet administrateur');
      }

      const clients = await this.usersService.getAgencyClients(user.agenceId);

      return {
        success: true,
        message: 'Clients retrieved successfully',
        data: clients
      };
    } catch (error) {
      if (error instanceof ForbiddenException) {
        throw error;
      }
      console.error('Controller error:', error);
      throw new InternalServerErrorException('Failed to retrieve agency clients');
    }
  }

  @ApiResponse({ status: 200, description: 'User details', type: User })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiOperation({ summary: "Get user by ID" })
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard)
  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser() currentUser: User) {
    try {
      const user = await this.usersService.findOne(id);

      if (!user) {
        throw new NotFoundException(`Utilisateur avec l'ID ${id} non trouvé`);
      }

      // Vérifier les permissions (selon les mêmes règles que pour update)
      if (currentUser.id !== id && currentUser.role !== Role.SUPER_ADMIN) {
        if (currentUser.role === Role.ADMIN_AGENCE) {
          if (user.agenceId !== currentUser.agenceId) {
            throw new ForbiddenException('Vous ne pouvez consulter que les utilisateurs de votre agence');
          }
        } else {
          throw new ForbiddenException('Vous ne pouvez consulter que votre propre profil');
        }
      }

      // Supprimer le mot de passe avant de retourner l'utilisateur
      const { motDePasse, ...result } = user;
      return result;
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      console.error('Controller error:', error);
      throw new InternalServerErrorException('Failed to retrieve user');
    }
  }

  @ApiResponse({ status: 200, description: 'User updated', type: User })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient rights' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 409, description: 'Conflict - e.g. email already in use' })
  @ApiParam({ name: 'id', description: 'User ID to update' })
  @ApiOperation({ summary: "Update user" })
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard)
  @Put(':id')
  async update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto, @CurrentUser() currentUser: User) {
    try {
      return await this.usersService.updateUser(id, updateUserDto, currentUser);
    } catch (error) {
      if (error instanceof NotFoundException ||
        error instanceof ConflictException ||
        error instanceof BadRequestException) {
        throw error;
      }
      console.error('Controller error:', error);
      throw new InternalServerErrorException('Failed to update user');
    }
  }

  @ApiResponse({ status: 200, description: 'User deleted' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Only super admin can delete users' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiParam({ name: 'id', description: 'User ID to delete' })
  @ApiOperation({ summary: "Delete user (Super Admin only)" })
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, SuperAdminGuard)
  @SuperAdminOnly()
  @Delete(':id')
  async remove(@Param('id') id: string, @CurrentUser() currentUser: User) {
    try {
      return await this.usersService.deleteUser(id, currentUser);
    } catch (error) {
      if (error instanceof NotFoundException ||
        error instanceof ConflictException ||
        error instanceof ForbiddenException) {
        throw error;
      }
      console.error('Controller error:', error);
      throw new InternalServerErrorException('Failed to delete user');
    }
  }

  @Post('profile/image')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Upload user profile image' })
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
  @ApiResponse({ status: 200, description: 'Image uploaded successfully' })
  @ApiResponse({ status: 400, description: 'Invalid image format' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads/profiles',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
      },
    }),
    fileFilter: (req, file, cb) => {
      if (!file.originalname.match(/\.(jpg|jpeg|png|gif)$/)) {
        return cb(new BadRequestException('Only image files are allowed!'), false);
      }
      cb(null, true);
    },
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB limit
    },
  }))
  async uploadProfileImage(
    @CurrentUser() user: User,
    @UploadedFile() file: Express.Multer.File,
  ) {
    try {
      if (!file) {
        throw new BadRequestException('No file uploaded');
      }

      // Mettre à jour le profil de l'utilisateur avec le chemin de l'image
      const imagePath = `/uploads/profiles/${file.filename}`;
      await this.usersService.updateUser(user.id, { image: imagePath }, user);

      return {
        success: true,
        message: 'Profile image uploaded successfully',
        data: {
          image: imagePath
        }
      };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      console.error('Error uploading profile image:', error);
      throw new InternalServerErrorException('Failed to upload profile image');
    }
  }

  @ApiResponse({ status: 200, description: 'Compte utilisateur supprimé' })
  @ApiResponse({ status: 401, description: 'Non autorisé' })
  @ApiResponse({ status: 404, description: 'Utilisateur non trouvé' })
  @ApiResponse({ status: 409, description: 'Conflit - L\'utilisateur a des réservations actives' })
  @ApiOperation({
    summary: "Supprimer son propre compte",
    description: "Permet à un client de supprimer son propre compte. La suppression n'est pas possible si le client a des réservations actives."
  })
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard)
  @Delete('profile/delete')
  async deleteOwnAccount(@CurrentUser() currentUser: User) {
    try {
      return await this.usersService.deleteOwnAccount(currentUser.id);
    } catch (error) {
      if (error instanceof NotFoundException ||
        error instanceof ConflictException) {
        throw error;
      }
      console.error('Controller error:', error);
      throw new InternalServerErrorException('Échec de la suppression du compte');
    }
  }

  @ApiResponse({ status: 200, description: 'Mot de passe modifié avec succès' })
  @ApiResponse({ status: 400, description: 'Données invalides' })
  @ApiResponse({ status: 401, description: 'Non autorisé' })
  @ApiResponse({ status: 404, description: 'Utilisateur non trouvé' })
  @ApiOperation({
    summary: "Changer son mot de passe",
    description: "Permet à un utilisateur de changer son mot de passe sans avoir besoin de le réinitialiser. L'utilisateur doit fournir son mot de passe actuel pour des raisons de sécurité."
  })
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard)
  @Post('profile/change-password')
  async changePassword(@CurrentUser() currentUser: User, @Body() changePasswordDto: ChangePasswordDto) {
    try {
      return await this.usersService.changePassword(
        currentUser.id,
        changePasswordDto.currentPassword,
        changePasswordDto.newPassword
      );
    } catch (error) {
      if (error instanceof NotFoundException ||
        error instanceof BadRequestException) {
        throw error;
      }
      console.error('Controller error:', error);
      throw new InternalServerErrorException('Échec du changement de mot de passe');
    }
  }
}