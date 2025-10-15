import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReservationService } from './reservation.service';
import { ReservationController } from './reservation.controller';
import { Reservation } from './entities/reservation.entity';
import { Vehicule } from '../vehicule/entities/vehicule.entity';
import { Reglement } from '../reglement/entities/reglement.entity';
import { User } from 'src/users/entities/user.entity';
import { Option } from 'src/options/entities/option.entity';
import { Agence } from 'src/agence/entities/agence.entity';
import { PromotionModule } from 'src/promotions/promotions.module';
import { ReservationScheduler } from './reservation.scheduler';
import { ReglementModule } from 'src/reglement/reglement.module';
import { ScheduleModule } from '@nestjs/schedule';
import { NotificationModule } from 'src/notifications/notification.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Reservation, User, Vehicule, Reglement, Option, Agence]),
    ReglementModule,
    ScheduleModule.forRoot(),
    PromotionModule,
    NotificationModule,
  ],
  controllers: [ReservationController],
  providers: [ReservationService, ReservationScheduler],
  exports: [ReservationService], // Permet d'utiliser ReservationService dans d'autres modules
})
export class ReservationModule { }
