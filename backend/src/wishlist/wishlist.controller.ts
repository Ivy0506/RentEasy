import { Controller, Get, Post, Delete, Body, Param, UseGuards, ParseIntPipe } from '@nestjs/common';
import { WishlistService } from './wishlist.service';
import { AddToWishlistDto } from './dto/add-to-wishlist.dto';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { RolesGuard } from 'src/roles/roles.guard';
import { Roles } from 'src/roles/roles.decorator';
import { Role } from 'src/roles/roles.enum';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { User } from 'src/users/entities/user.entity';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { Wishlist } from './entities/wishlist.entity';

@ApiTags('wishlist')
@Controller('wishlist')
@UseGuards(JwtAuthGuard, RolesGuard)
export class WishlistController {
    constructor(private readonly wishlistService: WishlistService) { }

    @Post()
    @Roles(Role.CLIENT)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Ajouter un véhicule à la liste de souhaits' })
    @ApiResponse({ status: 201, description: 'Véhicule ajouté à la liste de souhaits', type: Wishlist })
    @ApiResponse({ status: 400, description: 'Requête invalide' })
    @ApiResponse({ status: 404, description: 'Véhicule ou utilisateur non trouvé' })
    @ApiResponse({ status: 409, description: 'Le véhicule est déjà dans la liste de souhaits' })
    async addToWishlist(
        @CurrentUser() user: User,
        @Body() addToWishlistDto: AddToWishlistDto
    ) {
        return await this.wishlistService.addToWishlist(user.id, addToWishlistDto);
    }

    @Get()
    @Roles(Role.CLIENT)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Récupérer la liste de souhaits de l\'utilisateur actuel' })
    @ApiResponse({ status: 200, description: 'Liste de souhaits récupérée avec succès', type: [Wishlist] })
    async getWishlist(@CurrentUser() user: User) {
        return await this.wishlistService.getWishlist(user.id);
    }

    @Delete(':id')
    @Roles(Role.CLIENT)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Supprimer un élément de la liste de souhaits' })
    @ApiParam({ name: 'id', description: 'ID de l\'élément de la liste de souhaits' })
    @ApiResponse({ status: 200, description: 'Élément supprimé avec succès' })
    @ApiResponse({ status: 404, description: 'Élément non trouvé ou non autorisé' })
    async removeFromWishlist(
        @CurrentUser() user: User,
        @Param('id', ParseIntPipe) wishlistItemId: number
    ) {
        await this.wishlistService.removeFromWishlist(user.id, wishlistItemId);
        return { message: 'Élément supprimé de la liste de souhaits' };
    }

    @Get('check/:vehiculeId')
    @Roles(Role.CLIENT)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({ summary: 'Vérifier si un véhicule est dans la liste de souhaits de l\'utilisateur' })
    @ApiParam({ name: 'vehiculeId', description: 'ID du véhicule à vérifier' })
    @ApiResponse({ status: 200, description: 'Statut vérifié avec succès' })
    async isInWishlist(
        @CurrentUser() user: User,
        @Param('vehiculeId', ParseIntPipe) vehiculeId: number
    ) {
        const isInWishlist = await this.wishlistService.isInWishlist(user.id, vehiculeId);
        return { isInWishlist };
    }
} 