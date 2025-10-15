import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReglementService } from './reglement.service';
import { ReglementController } from './reglement.controller';
import { Reglement } from './entities/reglement.entity';
import { Reservation } from '../reservation/entities/reservation.entity';
import { User } from 'src/users/entities/user.entity';
import { Agence } from 'src/agence/entities/agence.entity';
import { PaymentService } from './payment.service';
import { PaymentController } from './payment.controller';
import { WebhookController } from './webhook.controller';
import { ConfigModule } from '@nestjs/config';
import { NotificationModule } from 'src/notifications/notification.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Reglement, Reservation, User, Agence]),
    ConfigModule,
    NotificationModule,
  ],
  controllers: [ReglementController, PaymentController, WebhookController],
  providers: [ReglementService, PaymentService],
  exports: [ReglementService, PaymentService], // Permet l'utilisation dans d'autres modules
})
export class ReglementModule { }
