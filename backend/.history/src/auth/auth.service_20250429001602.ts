import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcryptjs';
import { LoginDto } from './dtos/login.dto'; // Make sure you have this DTO

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      return null;
    }
    
    const isPasswordValid = await bcrypt.compare(password, user.motDePasse);
    if (!isPasswordValid) {
      return null;
    }
    
    const { motDePasse, ...result } = user;
    return result;
  }

  async login(loginDto: LoginDto) {
    try {
      console.log('Login attempt for email:', loginDto.email);
      
      const user = await this.usersService.findByEmail(loginDto.email);
      if (!user) {
        console.error('User not found:', loginDto.email);
        throw new UnauthorizedException('Invalid credentials');
      }
      
      const isPasswordValid = await bcrypt.compare(loginDto.motDePasse, user.motDePasse);
      if (!isPasswordValid) {
        console.error('Invalid password for user:', loginDto.email);
        throw new UnauthorizedException('Invalid credentials');
      }
      
      // Create payload - make sure this matches what your JwtStrategy expects
      const payload = {
        id: user.id,
        email: user.email,
        role: user.role
      };
      
      console.log('Creating token with payload:', {
        id: payload.id,
        email: payload.email,
        role: payload.role
      });
      
      // Generate token
      const token = this.jwtService.sign(payload);
      
      // Remove password from response
      const { motDePasse, ...safeUser } = user;
      
      return {
        access_token: token,
        user: safeUser,
      };
    } catch (error) {
      console.error('Login error:', error.message);
      throw error;
    }
  }
}