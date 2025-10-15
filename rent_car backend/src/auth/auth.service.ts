import { Injectable, UnauthorizedException, ConflictException, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { User } from 'src/users/entities/user.entity';
import { compare, hash, genSalt } from 'bcryptjs';
import { RegisterDto } from './register.dto';
import { Role } from 'src/roles/roles.enum';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Agence } from 'src/agence/entities/agence.entity';
import { randomBytes } from 'crypto';
import * as nodemailer from 'nodemailer';

// Fonction utilitaire pour comparer les rôles en toute sécurité
function hasRole(roleToCheck: any, expectedRole: Role): boolean {
  return roleToCheck === expectedRole || roleToCheck === expectedRole.toString();
}

function isAdminRole(roleToCheck: any): boolean {
  return hasRole(roleToCheck, Role.SUPER_ADMIN) || hasRole(roleToCheck, Role.ADMIN_AGENCE);
}

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,

    @InjectRepository(Agence)
    private agenceRepository: Repository<Agence>,
  ) { }

  private async sendEmail(to: string, subject: string, html: string) {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: process.env.RESET_EMAIL_USER,
        pass: process.env.RESET_EMAIL_PASS
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    try {
      await transporter.verify();
      await transporter.sendMail({
        from: `"Support" <${process.env.RESET_EMAIL_USER}>`,
        to,
        subject,
        html
      });
    } catch (error) {
      console.error('Erreur lors de l\'envoi de l\'email:', error);
      throw new Error(`Erreur d'envoi d'email: ${error.message}`);
    }
  }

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

    // Valider les champs communs obligatoires
    if (!dto.nom || !dto.prenom || !dto.email || !dto.motDePasse || !dto.telephone || !dto.adresse) {
      throw new BadRequestException('Tous les champs obligatoires doivent être remplis');
    }

    // Valider les champs spécifiques au rôle CLIENT
    if (role === Role.CLIENT) {
      if (!dto.numeroPermis || !dto.dateDelivrancePermis || !dto.dateExpirationPermis) {
        throw new BadRequestException('Pour un client, les informations de permis sont obligatoires');
      }
    }

    // Validate email format
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dto.email)) {
      throw new BadRequestException('Format d\'email invalide');
    }

    // Validate password length
    if (dto.motDePasse.length < 6) {
      throw new BadRequestException('Le mot de passe doit contenir au moins 6 caractères');
    }

    // ✅ Créer utilisateur avec les champs appropriés selon le rôle
    try {
      // @ts-ignore - Désactiver les vérifications de type pour permettre la comparaison d'enums
      const userData: any = {
        nom: dto.nom,
        prenom: dto.prenom,
        email: dto.email,
        motDePasse: dto.motDePasse,
        telephone: dto.telephone,
        adresse: dto.adresse,
        role: role,
        // @ts-ignore - Désactiver les vérifications de type pour permettre la comparaison d'enums
        isEmailConfirmed: role === Role.SUPER_ADMIN || role === Role.ADMIN_AGENCE,
        emailConfirmationToken: null,
      };

      console.log('Role:', role);
      // @ts-ignore - Désactiver les vérifications de type pour permettre la comparaison d'enums
      console.log('isEmailConfirmed défini à:', role === Role.SUPER_ADMIN || role === Role.ADMIN_AGENCE);

      // Ajouter l'image si elle est fournie
      if (dto.image) {
        userData.image = dto.image;
      }

      // Ajouter les champs spécifiques au CLIENT
      if (role === Role.CLIENT) {
        userData.numeroPermis = dto.numeroPermis;
        userData.dateDelivrancePermis = dto.dateDelivrancePermis;
        userData.dateExpirationPermis = dto.dateExpirationPermis;
        // Générer un code à 6 chiffres
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        userData.emailConfirmationToken = code;
      }

      const user = await this.usersService.createUser(userData);

      // Envoi de l'email de confirmation UNIQUEMENT pour les clients
      if (role === Role.CLIENT) {
        await this.sendEmail(
          user.email,
          'Code de confirmation',
          `<p>Bonjour,</p><p>Merci de vous être inscrit. Voici votre code de confirmation :</p><h2>${user.emailConfirmationToken}</h2><p>Si vous n'êtes pas à l'origine de cette inscription, ignorez ce message.</p>`
        );
      }

      return user;
    } catch (error) {
      console.error('Error creating user:', error);
      throw new BadRequestException(`Erreur lors de la création de l'utilisateur: ${error.message}`);
    }
  }

  // 🔹 Login
  async login(email: string, motDePasse: string) {
    try {
      const user: User | null = await this.usersService.findByEmail(email);

      if (!user) {
        throw new UnauthorizedException('Identifiants invalides');
      }

      // Vérification d'email uniquement pour les clients
      if (!user.isEmailConfirmed && user.role === Role.CLIENT) {
        throw new UnauthorizedException('Veuillez confirmer votre email avant de vous connecter.');
      }

      let isMotDePasseValid = false;
      try {
        isMotDePasseValid = await compare(motDePasse, user.motDePasse);
      } catch (error) {
        console.error('Error during password comparison:', error);
        throw new UnauthorizedException('Erreur lors de la validation du mot de passe');
      }

      if (!isMotDePasseValid) {
        throw new UnauthorizedException('Mot de passe incorrect');
      }

      const token = this.generateJwt(user);

      return {
        access_token: token,
        user,
      };
    } catch (error) {
      console.error('Login error:', error);
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Erreur lors de la connexion');
    }
  }

  // 🔐 Générer JWT
  generateJwt(user: User): string {
    const payload = {
      id: user.id,
      email: user.email,
      role: user.role
    };
    return this.jwtService.sign(payload);
  }

  // 🔐 Comparer les mots de passe
  async validatemotDePasse(plain: string, hashed: string): Promise<boolean> {
    return await compare(plain, hashed);
  }

  async requestPasswordReset(email: string, role?: Role) {
    if (!email) {
      throw new BadRequestException('Email requis');
    }
    
    // Validate email format
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('Format d\'email invalide');
    }
    
    const user = await this.usersService.findByEmail(email);
    
    // Pour des raisons de sécurité, ne pas indiquer si l'email existe ou non
    if (!user) {
      return { message: 'Si cet email existe, un lien de réinitialisation a été envoyé.' };
    }

    // Check if the user's role matches the requested role (if specified)
    if (role && user.role !== role) {
      return { message: 'Si cet email existe, un lien de réinitialisation a été envoyé.' };
    }
    
    try {
      const token = randomBytes(32).toString('hex');
      const resetTokenExpires = new Date(Date.now() + 1000 * 60 * 60); // 1h
      
      await this.usersService.updateUser(user.id, { resetToken: token, resetTokenExpires }, user);

      // Use different reset URLs based on role
      const resetUrl = role === Role.ADMIN_AGENCE
        ? `http://localhost:4300/#/reset-password?token=${token}` // Admin frontend URL with hash
        : `http://localhost:4200/reset-password?token=${token}`; // Client frontend URL
      
      await this.sendEmail(
        user.email,
        'Réinitialisation de votre mot de passe',
        `
          <p>Bonjour,</p>
          <p>Vous avez demandé la réinitialisation de votre mot de passe.</p>
          <p><a href="${resetUrl}">Cliquez ici pour réinitialiser votre mot de passe</a></p>
          <p>Ce lien expirera dans 1 heure.</p>
          <p>Si vous n'avez pas demandé cette réinitialisation, veuillez ignorer ce message.</p>
        `
      );
      
      return { message: 'Si cet email existe, un lien de réinitialisation a été envoyé.' };
    } catch (error) {
      console.error('Error during password reset request:', error);
      return { message: 'Si cet email existe, un lien de réinitialisation a été envoyé.' };
    }
  }

  async resetPassword(token: string, newPassword: string, role?: Role) {
    if (!token || !newPassword) {
      throw new BadRequestException('Token et nouveau mot de passe requis');
    }

    // Vérifier si le nouveau mot de passe est valide
    if (newPassword.length < 6) {
      throw new BadRequestException('Le nouveau mot de passe doit contenir au moins 6 caractères');
    }

    const user = await this.usersService.findByResetToken(token);
    
    if (!user) {
      throw new BadRequestException('Token invalide ou expiré');
    }

    // Check if the user's role matches the requested role (if specified)
    if (role && user.role !== role) {
      throw new BadRequestException('Token invalide ou expiré');
    }
    
    if (!user.resetTokenExpires || user.resetTokenExpires < new Date()) {
      throw new BadRequestException('Token expiré');
    }
    
    try {
      await this.usersService.updateResetPassword(
        user.id,
        newPassword,
        token
      );
      
      return { message: 'Mot de passe réinitialisé avec succès.' };
    } catch (error) {
      console.error('Error while resetting password:', error);
      throw new InternalServerErrorException('Erreur lors de la réinitialisation du mot de passe');
    }
  }

  // Nouvelle méthode de confirmation d'email
  async confirmEmail(token: string) {
    const user = await this.usersService.findByEmailConfirmationToken(token);
    if (!user) throw new BadRequestException('Token invalide');
    user.isEmailConfirmed = true;
    user.emailConfirmationToken = null;
    await this.usersService.save(user);
    return { message: 'Email confirmé avec succès.' };
  }

  async confirmEmailCode(email: string, code: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user || user.role !== Role.CLIENT) throw new BadRequestException('Utilisateur non trouvé ou non client');
    if (user.emailConfirmationToken !== code) throw new BadRequestException('Code invalide');
    user.isEmailConfirmed = true;
    user.emailConfirmationToken = null;
    await this.usersService.save(user);
    return { message: 'Email confirmé avec succès.' };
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