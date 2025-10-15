import { Injectable, UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { User } from 'src/users/entities/user.entity';
import { compare } from 'bcryptjs';
import { RegisterDto } from './register.dto';
import { Role } from 'src/roles/roles.enum';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Agence } from 'src/agence/entities/agence.entity';
import { CreateSuperAdminDto } from './super-admin.dto';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,

    @InjectRepository(Agence)
    private agenceRepository: Repository<Agence>,
  ) {}

  // ✅ Méthode unique pour enregistrer client ou agence
  async register(dto: RegisterDto): Promise<User> {
    const { email, role } = dto;

    // 🔎 Vérifier si l'utilisateur existe
    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) {
      throw new ConflictException('Email déjà utilisé');
    }

    // 🔐 Par sécurité, ne pas accepter de super_admin via ce formulaire
    if (role === Role.SUPER_ADMIN) {
      throw new BadRequestException('Inscription super admin interdite via ce formulaire');
    }

    // ✅ Créer utilisateur
    const user = await this.usersService.createUser({
      nom: dto.nom,
      prenom: dto.prenom,
      email: dto.email,
      motDePasse: dto.motDePasse,
      telephone: dto.telephone,
      adresse: dto.adresse,
      role: role,
    });

    // ✅ Si c’est une agence → créer aussi une entité `Agence`
    if (role === Role.ADMIN_AGENCE) {
      const agence = this.agenceRepository.create({
        nom: dto.nom,
        email: dto.email,
        matriculeFiscal: dto.matriculeFiscal,
        telephone: dto.telephone,
        adresse: dto.adresse,
        ville: dto.ville,
        pays: dto.pays,
        codePostal: dto.codePostal,
        horairesOuverture: dto.horairesOuverture,
        horairesFermeture: dto.horairesFermeture,
        image: dto.image,
        superAdmin: user, // relation entre agence et user
      });

      await this.agenceRepository.save(agence);
    }

    return user;
  }

  // 🔹 Login
  async login(email: string, motDePasse: string) {
    const user: User | null = await this.usersService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Identifiants invalides');
    }

    const isMotDePasseValid = await compare(motDePasse, user.motDePasse);
    if (!isMotDePasseValid) {
      throw new UnauthorizedException('Mot de passe incorrect');
    }

    const token = this.generateJwt(user);
    return {
      access_token: token,
      user,
    };
  }

  // 🔐 Générer JWT
  generateJwt(user: User): string {
    const payload = { id: user.id, email: user.email, role: user.role };
    return this.jwtService.sign(payload);
  }

  // 🔐 Comparer les mots de passe
  async validatemotDePasse(plain: string, hashed: string): Promise<boolean> {
    return await compare(plain, hashed);
  }


  async createSuperAdmin(dto: CreateSuperAdminDto): Promise<User> {
    return await this.usersService.createUser({
      ...dto,
      role: Role.SUPER_ADMIN,
    });
  }


}

  /*async validateUser(email: string, motDePasse: string) {
    const user = await this.usersService.findByEmail(email);
    console.log('User found:', user); // Debug which user was found
  
    if (!user || !user.motDePasse) {
      console.log('User not found or has no motDePasse');
      throw new UnauthorizedException('User not found');
    }
  
    console.log(Comparing motDePasse "${motDePasse}" with hash: ${user.motDePasse});
    const ismotDePasseValid = await compare(motDePasse, user.motDePasse);
    console.log('Password valid:', ismotDePasseValid);
  
    if (!ismotDePasseValid) {
      console.log('motDePasse comparison failed');
      throw new UnauthorizedException('Invalid motDePasse');
    }
  
    const { motDePasse: _, ...result } = user;
    return result;
  }*/

