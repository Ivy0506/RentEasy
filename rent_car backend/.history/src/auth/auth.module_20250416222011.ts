import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module'; // ✅ Import du module Users
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from './jwt.strategy';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RolesModule } from 'src/roles/roles.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Agence } from 'src/agence/entities/agence.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Agence]),
    ConfigModule, // ✅ Importer seulement ici, forRoot() doit être dans app.module.ts
    UsersModule,  // ✅ Ajout ici pour que UsersService soit disponible
    PassportModule,

    JwtModule.registerAsync({
      imports: [ConfigModule,ConfigModule.forRoot({ isGlobal: true }),AuthModule,RolesModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '1h' },
      }),
    }),
  ],
  providers: [AuthService, JwtStrategy], // ❌ Suppression de UsersService (déjà dans UsersModule)
  controllers: [AuthController],
  exports: [AuthService], // Permet d'utiliser AuthService ailleurs
})
export class AuthModule {}
