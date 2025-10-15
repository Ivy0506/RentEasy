import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AvisService } from './avis.service';
import { AvisController } from './avis.controller';
import { Avis } from './entities/avis.entity';
import { User } from 'src/users/entities/user.entity';
import { Vehicule } from 'src/vehicule/entities/vehicule.entity';
import { Agence } from 'src/agence/entities/agence.entity';
import { RepositoriesModule } from 'src/repositories/repositories.module';
import { AvisRepository } from './repositories/avis.repository';
import { Reservation } from 'src/reservation/entities/reservation.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Avis, User, Vehicule, Agence, Reservation]),
    RepositoriesModule
  ],
  controllers: [AvisController],
  providers: [AvisService, AvisRepository],
  exports: [AvisService, AvisRepository]
})
export class AvisModule { }