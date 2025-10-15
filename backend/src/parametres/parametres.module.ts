import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ParametresService } from './parametres.service';
import { ParametresController } from './parametres.controller';
import { Parametres } from './entities/parametres.entity';
import { AgenceModule } from 'src/agence/agence.module';

@Module({
  imports: [TypeOrmModule.forFeature([Parametres]),AgenceModule], // 🚀 Vérifie bien cette ligne !
  controllers: [ParametresController],
  providers: [ParametresService],
  exports: [ParametresService], // ✅ Permet l'accès depuis d'autres modules
})
export class ParametresModule{}
