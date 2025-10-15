import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VehiculeService } from './vehicule.service';
import { VehiculeController } from './vehicule.controller';
import { Vehicule } from './entities/vehicule.entity';
import { AgenceModule } from 'src/agence/agence.module';
import { Categorie } from 'src/categorie/entites/categorie.entity';
import { User } from 'src/users/entities/user.entity';
import { CommonModule } from 'src/common/common.module';
import { MarqueModule } from './marque/marque.module';
import { ModeleModule } from './modele/modele.module';
import { Marque } from './entities/marque.entity';
import { Modele } from './entities/modele.entity';
import { PromotionModule } from '../promotions/promotions.module';

@Module({
  imports: [
    AgenceModule,
    MarqueModule,
    ModeleModule,
    TypeOrmModule.forFeature([Vehicule, Categorie, User, Marque, Modele]),
    CommonModule,
    PromotionModule
  ],
  controllers: [VehiculeController],
  providers: [VehiculeService],
  exports: [VehiculeService], // ✅ Permet l'accès depuis d'autres modules
})
export class VehiculeModule { }
