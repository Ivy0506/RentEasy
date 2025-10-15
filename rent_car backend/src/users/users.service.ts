import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dtos/create-user.dto';
import { InternalServerErrorException, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { Role } from 'src/roles/roles.enum';
import * as bcrypt from 'bcryptjs';
import { genSalt, hash } from 'bcryptjs';
import { Reservation } from 'src/reservation/entities/reservation.entity';
import { Agence } from 'src/agence/entities/agence.entity';

@Injectable()
export class UsersService implements OnModuleInit {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Reservation)
    private readonly reservationRepository: Repository<Reservation>,
    @InjectRepository(Agence)
    private readonly agenceRepository: Repository<Agence>,
  ) { }

  async onModuleInit() {
    // Créer un super administrateur par défaut s'il n'existe pas
    await this.createDefaultSuperAdmin();
  }

  private async createDefaultSuperAdmin() {
    const superAdminEmail = 'aouinnour26@gmail.com';
    const existingSuperAdmin = await this.findByEmail(superAdminEmail);

    if (!existingSuperAdmin) {
      console.log('Creating default super admin account...');
      try {
        await this.createUser({
          email: superAdminEmail,
          motDePasse: '123456789',
          nom: 'Super',
          prenom: 'Admin',
          role: Role.SUPER_ADMIN,
          telephone: '+21650123456', // Valeur par défaut
          adresse: 'Adresse Super Admin', // Valeur par défaut
        });
        console.log('Default super admin account created successfully!');
      } catch (error) {
        console.error('Failed to create default super admin:', error.message);
      }
    } else {
      console.log('Default super admin account already exists');
    }
  }

  // 🔹 Créer un utilisateur
  async createUser(createUserDto: CreateUserDto): Promise<User> {
    try {
      // Vérification si l'email est déjà utilisé
      const existingUser = await this.findByEmail(createUserDto.email);
      if (existingUser) {
        throw new ConflictException('Email déjà utilisé');
      }

      const userEntity = this.usersRepository.create({
        ...createUserDto,
        role: createUserDto.role as Role, // Assurez-vous que le rôle est du type Role
      });

      // Sauvegarder le nouvel utilisateur dans la base de données
      return await this.usersRepository.save(userEntity);
    } catch (error) {
      console.error('Erreur lors de la création de l\'utilisateur:', error.message);
      throw new InternalServerErrorException('Erreur interne lors de la création de l\'utilisateur');
    }
  }

  // 🔹 Recherche d'un utilisateur par email
  async findByEmail(email: string): Promise<User | null> {
    try {
      const user = await this.usersRepository.findOne({ where: { email } });
      return user || null; // S'assure de toujours retourner `User` ou `null`
    } catch (error) {
      console.error('Erreur lors de la recherche de l\'utilisateur par email:', error.message);
      throw new InternalServerErrorException('Erreur interne lors de la recherche de l\'utilisateur');
    }
  }

  // 🔹 Recherche d'un utilisateur par ID
  async findById(id: string): Promise<User | null> {
    try {
      const user = await this.usersRepository.findOne({ where: { id } });
      if (!user) {
        console.log(`Utilisateur avec ID ${id} non trouvé`);
        return null;
      }
      return user;
    } catch (error) {
      console.error('Erreur lors de la recherche de l\'utilisateur par ID:', error.message);
      throw new InternalServerErrorException('Erreur interne lors de la recherche de l\'utilisateur');
    }
  }

  // 🔹 Obtenir tous les utilisateurs
  async getAllUsers(role?: string): Promise<User[]> {
    try {
      console.log('Getting all users with role:', role);
      let query = this.usersRepository.createQueryBuilder('user');

      if (role) {
        // Convert the role to lowercase to match our enum values
        const lowerCaseRole = role.toLowerCase();
        if (!Object.values(Role).includes(lowerCaseRole as Role)) {
          console.warn(`Invalid role provided: ${role}`);
          throw new BadRequestException(`Invalid role: ${role}`);
        }
        query = query.where('user.role = :role', { role: lowerCaseRole });
      }

      const users = await query.getMany();
      console.log(`Found ${users.length} users`);

      // Remove sensitive information before returning
      return users.map(user => {
        const { motDePasse, ...userData } = user;
        return userData as User;
      });
    } catch (error) {
      console.error("Service error in getAllUsers:", error);
      throw new InternalServerErrorException('Erreur lors de la récupération des utilisateurs');
    }
  }

  // 🔹 Recherche d'utilisateurs par rôle
  async findByRole(role: string): Promise<User[]> {
    try {
      const lowerCaseRole = role.toLowerCase();
      if (!Object.values(Role).includes(lowerCaseRole as Role)) {
        console.warn(`Invalid role provided: ${role}`);
        return [];
      }

      return this.usersRepository.find({
        where: { role: lowerCaseRole as Role }
      });
    } catch (error) {
      console.error('Erreur lors de la recherche par rôle:', error.message);
      throw new InternalServerErrorException('Erreur interne lors de la recherche par rôle');
    }
  }

  async findOne(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ 
      where: { id },
      relations: ['reservations'] 
    });
  }

  // 🔹 Récupérer les clients d'une agence
  async getAgencyClients(agenceId: string): Promise<User[]> {
    try {
      // Trouver l'agence
      const agence = await this.agenceRepository.findOne({
        where: { id: agenceId }
      });

      if (!agence) {
        throw new NotFoundException('Agence non trouvée');
      }

      // Récupérer toutes les réservations liées à cette agence
      const reservations = await this.reservationRepository.find({
        where: { vehicule: { agence: { id: agenceId } } },
        relations: ['client', 'vehicule', 'vehicule.agence']
      });

      // Extraire les clients uniques des réservations
      const uniqueClients = new Map();

      reservations.forEach(reservation => {
        if (reservation.client && !uniqueClients.has(reservation.client.id)) {
          // Ne pas inclure le mot de passe dans la réponse
          const { motDePasse, ...clientData } = reservation.client;
          uniqueClients.set(reservation.client.id, clientData);
        }
      });

      // Convertir la Map en tableau
      return Array.from(uniqueClients.values());
    } catch (error) {
      console.error('Erreur lors de la récupération des clients de l\'agence:', error.message);
      throw new InternalServerErrorException('Erreur lors de la récupération des clients de l\'agence');
    }
  }

  // 🔹 Mettre à jour un utilisateur
  async updateUser(id: string, updateData: Partial<User>, currentUser: User): Promise<User> {
    try {
      const user = await this.usersRepository.findOne({ where: { id } });

      if (!user) {
        throw new NotFoundException(`Utilisateur avec l'ID ${id} non trouvé`);
      }

      // Vérifier les permissions
      if (currentUser.id !== id && currentUser.role !== Role.SUPER_ADMIN) {
        // Si un ADMIN_AGENCE tente de modifier un utilisateur
        if (currentUser.role === Role.ADMIN_AGENCE) {
          // L'admin d'agence ne peut modifier que les utilisateurs de son agence
          if (user.agenceId !== currentUser.agenceId) {
            throw new ConflictException('Vous ne pouvez modifier que les utilisateurs de votre agence');
          }

          // L'admin d'agence ne peut pas modifier les rôles des utilisateurs
          if (updateData.role && updateData.role !== user.role) {
            throw new ConflictException('Vous n\'êtes pas autorisé à modifier le rôle des utilisateurs');
          }
        } else {
          // Un utilisateur normal ne peut modifier que son propre profil
          throw new ConflictException('Vous ne pouvez modifier que votre propre profil');
        }
      }

      // Si l'email est modifié, vérifier qu'il n'est pas déjà utilisé
      if (updateData.email && updateData.email !== user.email) {
        const existingUser = await this.findByEmail(updateData.email);
        if (existingUser) {
          throw new ConflictException('Cet email est déjà utilisé');
        }
      }

      // Vérifier que si le rôle est ADMIN_AGENCE, un agenceId est fourni
      const newRole = updateData.role || user.role;
      if (newRole === Role.ADMIN_AGENCE) {
        const agenceId = updateData.agenceId || user.agenceId;
        if (!agenceId) {
          throw new BadRequestException('Un administrateur d\'agence doit être associé à une agence (agenceId)');
        }
      }

      // Mettre à jour l'utilisateur
      Object.assign(user, updateData);

      // Sauvegarder les modifications
      const updatedUser = await this.usersRepository.save(user);

      // Supprimer le mot de passe avant de retourner l'utilisateur
      const { motDePasse, ...result } = updatedUser;
      return result as User;
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ConflictException) {
        throw error;
      }
      console.error('Erreur lors de la mise à jour de l\'utilisateur:', error.message);
      throw new InternalServerErrorException('Erreur interne lors de la mise à jour de l\'utilisateur');
    }
  }

  // 🔹 Supprimer un utilisateur
  async deleteUser(id: string, currentUser: User): Promise<{ message: string }> {
    try {
      const user = await this.usersRepository.findOne({ where: { id } });

      if (!user) {
        throw new NotFoundException(`Utilisateur avec l'ID ${id} non trouvé`);
      }

      // Vérifier les permissions
      if (currentUser.id !== id && currentUser.role !== Role.SUPER_ADMIN) {
        // Si un ADMIN_AGENCE tente de supprimer un utilisateur
        if (currentUser.role === Role.ADMIN_AGENCE) {
          // L'admin d'agence ne peut supprimer que les utilisateurs de son agence
          if (user.agenceId !== currentUser.agenceId) {
            throw new ConflictException('Vous ne pouvez supprimer que les utilisateurs de votre agence');
          }

          // L'admin d'agence ne peut pas supprimer d'autres admin_agence
          if (user.role === Role.ADMIN_AGENCE) {
            throw new ConflictException('Vous n\'êtes pas autorisé à supprimer d\'autres administrateurs d\'agence');
          }
        } else {
          // Un utilisateur normal ne peut supprimer que son propre profil
          throw new ConflictException('Vous ne pouvez supprimer que votre propre profil');
        }
      }

      // Supprimer l'utilisateur
      await this.usersRepository.remove(user);

      return { message: `Utilisateur avec l'ID ${id} supprimé avec succès` };
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ConflictException) {
        throw error;
      }
      console.error('Erreur lors de la suppression de l\'utilisateur:', error.message);
      throw new InternalServerErrorException('Erreur interne lors de la suppression de l\'utilisateur');
    }
  }

  async findByResetToken(token: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { resetToken: token } });
  }

  // Nouvelle méthode spécifique pour la réinitialisation de mot de passe
  async updateResetPassword(id: string, newPassword: string, token: string): Promise<void> {
    console.log(`Updating password for user ${id} with reset token`);
    try {
      // Vérifier que l'utilisateur existe et possède le bon token
      const user = await this.usersRepository.findOne({
        where: {
          id: id,
          resetToken: token
        }
      });

      if (!user) {
        console.error('User not found or token mismatch');
        throw new NotFoundException('Utilisateur non trouvé ou token invalide');
      }

      // Hacher manuellement le mot de passe car nous contournons les hooks de l'entité
      const salt = await genSalt();
      const hashedPassword = await hash(newPassword, salt);

      // Mise à jour directe sans passer par les hooks de l'entité
      await this.usersRepository.createQueryBuilder()
        .update(User)
        .set({
          motDePasse: hashedPassword,
          resetToken: null,
          resetTokenExpires: null
        })
        .where("id = :id AND resetToken = :token", { id, token })
        .execute();

      console.log('Password reset successful');
    } catch (error) {
      console.error('Error in updateResetPassword:', error);
      throw new InternalServerErrorException('Erreur lors de la mise à jour du mot de passe');
    }
  }

  async findByEmailConfirmationToken(token: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { emailConfirmationToken: token } });
  }

  async save(user: User): Promise<User> {
    return this.usersRepository.save(user);
  }

  async updateProfileImage(userId: string, imageUrl: string): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    user.image = imageUrl;
    return await this.usersRepository.save(user);
  }

  // Permettre à un utilisateur de supprimer son propre compte
  async deleteOwnAccount(userId: string): Promise<{ success: boolean; message: string }> {
    try {
      const user = await this.findOne(userId);
      
      if (!user) {
        throw new NotFoundException(`Utilisateur avec l'ID ${userId} non trouvé`);
      }

      // Vérifiez s'il y a des réservations en cours
      const hasActiveReservations = user.reservations?.some(
        (reservation) => reservation.statut === 'approuvee' && new Date(reservation.dateFin) > new Date()
      );

      if (hasActiveReservations) {
        throw new ConflictException(
          'Vous ne pouvez pas supprimer votre compte car vous avez des réservations en cours. Veuillez les annuler avant de supprimer votre compte.'
        );
      }

      // Suppression de l'utilisateur
      await this.usersRepository.remove(user);
      
      return {
        success: true,
        message: 'Votre compte a été supprimé avec succès',
      };
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ConflictException) {
        throw error;
      }
      console.error('Erreur lors de la suppression du compte:', error.message);
      throw new InternalServerErrorException('Erreur interne lors de la suppression du compte');
    }
  }

  // Permettre à un utilisateur de changer son mot de passe
  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    try {
      // Trouver l'utilisateur avec son mot de passe hashé
      const user = await this.usersRepository.findOne({ where: { id: userId } });
      
      if (!user) {
        throw new NotFoundException(`Utilisateur avec l'ID ${userId} non trouvé`);
      }

      // Vérifier que le mot de passe actuel est correct
      const isPasswordValid = await bcrypt.compare(currentPassword, user.motDePasse);
      
      if (!isPasswordValid) {
        throw new BadRequestException('Le mot de passe actuel est incorrect');
      }

      // Si le nouveau mot de passe est identique à l'ancien
      if (currentPassword === newPassword) {
        throw new BadRequestException('Le nouveau mot de passe doit être différent de l\'ancien');
      }

      // Hashage et mise à jour du mot de passe
      const salt = await genSalt();
      const hashedPassword = await hash(newPassword, salt);
      
      user.motDePasse = hashedPassword;
      await this.usersRepository.save(user);
      
      return {
        success: true,
        message: 'Votre mot de passe a été modifié avec succès',
      };
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      console.error('Erreur lors du changement de mot de passe:', error.message);
      throw new InternalServerErrorException('Erreur interne lors du changement de mot de passe');
    }
  }
}