import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AgenceModule } from './agence/agence.module';
import { VehiculeModule } from './vehicule/vehicule.module';
import { ReservationModule } from './reservation/reservation.module';
import { PromotionModule } from './promotions/promotions.module';
import { PromotionController } from './promotions/promotions.controller';
import { AvisModule } from './avis/avis.module';
import { OptionsModule } from './options/options.module';
import { ParametresModule } from './parametres/parametres.module';
import { CategorieModule } from './categorie/categorie.module';
import { ReglementModule } from './reglement/reglement.module';
import { ConfigModule } from '@nestjs/config';
import { RolesModule } from './roles/roles.module';
import { APP_GUARD } from '@nestjs/core';
import { RolesGuard } from './roles/roles.guard';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { CommonModule } from './common/common.module';
import { SuperAdminGuard } from './roles/super-admin.guard';
import { WishlistModule } from './wishlist/wishlist.module';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { Role } from './roles/roles.enum';
import { ChatbotModule } from './chatbot/chatbot.module';
import { ActivityModule } from './activity/activity.module';
import { StatisticsModule } from './statistics/statistics.module';
import { MessagesModule } from './messages/messages.module';

// Fonctions utilitaires pour comparer les rôles en toute sécurité
function hasRole(roleToCheck: any, expectedRole: Role): boolean {
  return String(roleToCheck) === String(expectedRole);
}

function isAdminRole(roleToCheck: any): boolean {
  return hasRole(roleToCheck, Role.SUPER_ADMIN) || hasRole(roleToCheck, Role.ADMIN_AGENCE);
}

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost', // Remplace par ton host PostgreSQL
      port: 5432,        // Remplace par ton port PostgreSQL
      username: 'postgres', // Remplace par ton user
      password: 'admin', // Remplace par ton mot de passe
      database: 'pfe',  // Remplace par ton nom de base
      autoLoadEntities: true, // Charge automatiquement les entités
      synchronize: true, // ❗ Attention en prod : à désactiver après le dev
    }),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'uploads'),
      serveRoot: '/uploads',
    }),
    UsersModule,
    AuthModule,
    AgenceModule,
    VehiculeModule,
    ReservationModule,
    PromotionModule,
    AvisModule,
    OptionsModule,
    ParametresModule,
    CategorieModule,
    ReglementModule,
    OptionsModule,
    RolesModule,
    CommonModule,
    WishlistModule,
    ChatbotModule,
    ActivityModule,
    StatisticsModule,
    MessagesModule,
  ],
  controllers: [AppController, PromotionController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_GUARD,
      useClass: SuperAdminGuard,
    },
  ],
})
export class AppModule { }
