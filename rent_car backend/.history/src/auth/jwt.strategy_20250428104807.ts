import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';  // Assure-toi d'importer le service user
import { JwtPayload } from './interfaces/jwt-payload.interface';  // Utilisation du type JwtPayload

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
    const user = await this.userService.findByEmail(payload.email);
    if (!user) {

    throw new UnauthorizedException('User not found or invalid token');}

   // return user; // Ceci sera injecté dans request.user
   const { motDePasse, ...safeUser } = user;
   return safeUser;
 }
  }
  

