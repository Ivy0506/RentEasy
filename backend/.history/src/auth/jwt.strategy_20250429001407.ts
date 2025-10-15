import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { User } from 'src/users/entities/user.entity';

// Update the interface to match your actual token structure
interface JwtPayload {
  id: string;       // This matches what's in your token
  email: string;
  role: string;
  iat?: number;     // Added by JWT
  exp?: number;     // Added by JWT
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private userService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET'),
    });
    console.log('JWT Strategy initialized with secret:', configService.get<string>('JWT_SECRET') ? '[SECRET PRESENT]' : '[SECRET MISSING]');
  }

  // Update validation to use id from payload instead of email if needed
  async validate(payload: JwtPayload) {
    console.log('JWT Strategy validating payload:', {
      id: payload.id,
      email: payload.email,
      role: payload.role,
    });
    
    // Try finding by ID first since that's more reliable
    let user: User | null = null;
    if (payload.id) {
      console.log('Looking up user by ID:', payload.id);
      user = await this.userService.findById(payload.id);
    }
    
    // If not found by ID, try by email as fallback
    if (!user && payload.email) {
      console.log('Looking up user by email:', payload.email);
      user = await this.userService.findByEmail(payload.email);
    }

    if (!user) {
      console.error('User not found with payload:', {
        id: payload.id,
        email: payload.email,
      });
      throw new UnauthorizedException('User not found or invalid token');
    }

    console.log('User authenticated successfully:', user.id);
    
    // Remove sensitive data before returning
    const { motDePasse, ...safeUser } = user;
    return safeUser;
  }
}