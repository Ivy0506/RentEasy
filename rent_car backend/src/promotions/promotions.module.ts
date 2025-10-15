import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Vehicule } from 'src/vehicule/entities/vehicule.entity';
import { Promotion } from './entites/promotions.entity';
import { PromotionController } from './promotions.controller';
import { PromotionService } from './promotions.service';
import { User } from 'src/users/entities/user.entity';
import { UsersModule } from 'src/users/users.module';
import { PromotionValidationService } from './services/promotion-validation.service';
import { NotificationModule } from 'src/notifications/notification.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Promotion, Vehicule, User]),
    UsersModule,
    NotificationModule
  ],
  controllers: [PromotionController],
  providers: [PromotionService, PromotionValidationService],
  exports: [PromotionService, PromotionValidationService],
})
export class PromotionModule { }
