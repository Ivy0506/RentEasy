import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Wishlist } from './entities/wishlist.entity';
import { User } from 'src/users/entities/user.entity';
import { Vehicule } from 'src/vehicule/entities/vehicule.entity';
import { AddToWishlistDto } from './dto/add-to-wishlist.dto';

@Injectable()
export class WishlistService {
    constructor(
        @InjectRepository(Wishlist)
        private wishlistRepository: Repository<Wishlist>,

        @InjectRepository(User)
        private userRepository: Repository<User>,

        @InjectRepository(Vehicule)
        private vehiculeRepository: Repository<Vehicule>,
    ) { }

    async addToWishlist(userId: string, addToWishlistDto: AddToWishlistDto): Promise<Wishlist> {
        // Vérification de l'existence de l'utilisateur
        const user = await this.userRepository.findOne({ where: { id: userId } });
        if (!user) {
            throw new NotFoundException('Utilisateur non trouvé');
        }

        // Vérification de l'existence du véhicule
        const vehicule = await this.vehiculeRepository.findOne({
            where: { id: addToWishlistDto.vehiculeId }
        });
        if (!vehicule) {
            throw new NotFoundException(`Véhicule avec l'ID ${addToWishlistDto.vehiculeId} non trouvé`);
        }

        // Vérification que le véhicule n'est pas déjà dans la liste de souhaits
        const existingWishlistItem = await this.wishlistRepository.findOne({
            where: { client: { id: userId }, vehicule: { id: addToWishlistDto.vehiculeId } }
        });

        if (existingWishlistItem) {
            throw new ConflictException('Ce véhicule est déjà dans votre liste de souhaits');
        }

        // Création d'un nouvel élément dans la liste de souhaits
        const wishlistItem = this.wishlistRepository.create({
            client: user,
            vehicule: vehicule
        });

        return await this.wishlistRepository.save(wishlistItem);
    }

    async getWishlist(userId: string): Promise<Wishlist[]> {
        // Vérification de l'existence de l'utilisateur
        const user = await this.userRepository.findOne({ where: { id: userId } });
        if (!user) {
            throw new NotFoundException('Utilisateur non trouvé');
        }

        // Récupération de la liste de souhaits
        return await this.wishlistRepository.find({
            where: { client: { id: userId } },
            relations: ['vehicule', 'vehicule.marque', 'vehicule.modele', 'vehicule.categorie', 'vehicule.agence']
        });
    }

    async removeFromWishlist(userId: string, wishlistItemId: number): Promise<void> {
        // Vérification de l'existence de l'élément et que l'utilisateur en est le propriétaire
        const wishlistItem = await this.wishlistRepository.findOne({
            where: { id: wishlistItemId, client: { id: userId } }
        });

        if (!wishlistItem) {
            throw new NotFoundException('Élément de liste de souhaits non trouvé ou non autorisé');
        }

        // Suppression de l'élément
        await this.wishlistRepository.remove(wishlistItem);
    }

    async isInWishlist(userId: string, vehiculeId: number): Promise<boolean> {
        const count = await this.wishlistRepository.count({
            where: { client: { id: userId }, vehicule: { id: vehiculeId } }
        });

        return count > 0;
    }
} 