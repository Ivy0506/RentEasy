import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dtos/create-user.dto';
import { InternalServerErrorException, ConflictException } from '@nestjs/common';
import { Role } from 'src/roles/roles.enum';
import * as bcrypt from 'bcryptjs'; // Assurez-vous d'importer bcryptjs
import { getSalt } from 'bcryptjs';

@Injectable()
export class UsersService {
  findAll() {
    throw new Error('Method not implemented.');
  }
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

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
      const user = await this.usersRepository.findOne({ where: { id} });
      return user || null;
    } catch (error) {
      console.error('Erreur lors de la recherche de l\'utilisateur par ID:', error.message);
      throw new InternalServerErrorException('Erreur interne lors de la recherche de l\'utilisateur');
    }
  }

  // 🔹 Obtenir tous les utilisateurs
  async getAllUsers(role?: string): Promise<User[]> {
    console.log('Getting users with role filter:', role);
    try {
      if (role) {
        const users = await this.usersRepository.find({ where: { role: role as Role } });
        console.log('Found users with role:', users.length);
        return users;
      } else {
        const users = await this.usersRepository.find();
        console.log('Found all users:', users.length);
        return users;
      }
    } catch (error) {
      console.error('Error in getAllUsers:', error);
      throw new InternalServerErrorException('Error retrieving users');
    }
  }
  

  /*
  async getAllUsers(): Promise<User[]> {
    try {
      return await this.usersRepository.find();
    } catch (error) {
      console.error('Erreur lors de la récupération de tous les utilisateurs:', error.message);
      throw new InternalServerErrorException('Erreur interne lors de la récupération de tous les utilisateurs');
    }
  }*/

//
  async findByRole(role: string): Promise<User[]> {
    return this.usersRepository.find({ where: { role: role as Role } });
  }


}
