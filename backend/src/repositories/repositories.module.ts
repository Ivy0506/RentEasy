// src/repositories/repositories.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Avis } from 'src/avis/entities/avis.entity';  // Importer l'entité Avis
import { AvisRepository } from 'src/avis/repositories/avis.repository';

@Module({
  imports: [TypeOrmModule.forFeature([Avis])], // Charger l'entité Avis avec TypeOrm
  providers: [AvisRepository],                 // Fournir le AvisRepository
  exports: [AvisRepository],                   // Exporter pour l'utiliser ailleurs
})
export class RepositoriesModule {}
