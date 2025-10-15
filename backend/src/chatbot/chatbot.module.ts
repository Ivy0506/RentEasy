import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatbotController } from './chatbot.controller';
import { ChatbotService } from './chatbot.service';
import { Vehicule } from '../vehicule/entities/vehicule.entity';
import { Marque } from '../vehicule/entities/marque.entity';
import { Modele } from '../vehicule/entities/modele.entity';
import { Agence } from '../agence/entities/agence.entity';
import { Option } from '../options/entities/option.entity';
import { Promotion } from '../promotions/entites/promotions.entity';
import { Parametres } from '../parametres/entities/parametres.entity';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Vehicule,
      Marque,
      Modele,
      Agence,
      Option,
      Promotion,
      Parametres,
    ]),
    ConfigModule,
  ],
  controllers: [ChatbotController],
  providers: [ChatbotService],
  exports: [ChatbotService],
})
export class ChatbotModule {} 