import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Agence } from './entities/agence.entity';
import { AgenceService } from './agence.service';
import { AgenceController } from './agence.controller';
import { User } from 'src/users/entities/user.entity';
import { VehiculeModule } from 'src/vehicule/vehicule.module';
import { Vehicule } from 'src/vehicule/entities/vehicule.entity';
import { Categorie } from 'src/categorie/entites/categorie.entity';
import { FileUploadService } from 'src/common/services/file-upload.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Agence, User, Vehicule, Categorie]),
    // Attention: on ne peut pas importer VehiculeModule ici car cela créerait une dépendance circulaire
    // VehiculeModule importe déjà AgenceModule
  ],
  providers: [AgenceService, FileUploadService],
  controllers: [AgenceController],
  exports: [AgenceService, TypeOrmModule], // Export TypeOrmModule pour que d'autres modules puissent l'utiliser
})
export class AgenceModule { }
