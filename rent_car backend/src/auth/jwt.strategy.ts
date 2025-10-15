import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';  // Assure-toi d'importer le service user
import { JwtPayload } from './interfaces/jwt-payload.interface';  // Utilisation du type JwtPayload
import { Role } from 'src/roles/roles.enum';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private userService: UsersService, // Injection du service User pour récupérer les informations de l'utilisateur
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET'),
    });
  }

  // Valider le payload et récupérer l'utilisateur depuis la base de données
  async validate(payload: JwtPayload) {
    const user = await this.userService.findOne(payload.id);

    if (!user) {
      throw new UnauthorizedException('User not found or invalid token');
    }

    // Ensure the role is properly typed
    const userWithRole = {
      ...user,
      role: user.role as Role
    };

    const { motDePasse, ...safeUser } = userWithRole;
    return safeUser;
  }
}