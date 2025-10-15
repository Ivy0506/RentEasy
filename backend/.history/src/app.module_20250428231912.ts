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

@Module({
  imports: [
    TypeOrmModule.forRoot({
     // isGlobal: true,
      type: 'postgres',
      host: 'localhost', // Remplace par ton host PostgreSQL
      port: 5432,        // Remplace par ton port PostgreSQL
      username: 'postgres', // Remplace par ton user
      password: 'admin', // Remplace par ton mot de passe
      database: 'easyRent',  // Remplace par ton nom de base
      autoLoadEntities: true, // Charge automatiquement les entités
      synchronize: true, // ❗ Attention en prod : à désactiver après le dev
    }),
    ConfigModule.forRoot({ isGlobal: true }),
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
  ],
  controllers: [AppController, PromotionController],
  providers: [AppService,  {
    provide: APP_GUARD,
    useClass: RolesGuard,

  },
]

})
export class AppModule {}
