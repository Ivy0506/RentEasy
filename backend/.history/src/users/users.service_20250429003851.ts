import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dtos/create-user.dto';
import { InternalServerErrorException, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { Role } from 'src/roles/roles.enum';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) { }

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
}