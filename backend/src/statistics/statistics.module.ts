import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StatisticsController } from './statistics.controller';
import { StatisticsService } from './statistics.service';
import { Vehicule } from '../vehicule/entities/vehicule.entity';
import { Reservation } from '../reservation/entities/reservation.entity';
import { User } from '../users/entities/user.entity';
import { Reglement } from '../reglement/entities/reglement.entity';
import { Agence } from '../agence/entities/agence.entity';
import { Avis } from '../avis/entities/avis.entity';
import { AgenceModule } from '../agence/agence.module';
import { ActivityModule } from '../activity/activity.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Vehicule,
      Reservation,
      User,
      Reglement,
      Agence,
      Avis
    ]),
    AgenceModule,
    ActivityModule
  ],
  controllers: [StatisticsController],
  providers: [StatisticsService],
  exports: [StatisticsService]
})
export class StatisticsModule {} 