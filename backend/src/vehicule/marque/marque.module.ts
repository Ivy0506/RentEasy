import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Marque } from '../entities/marque.entity';
import { MarqueController } from './marque.controller';
import { MarqueService } from './marque.service';

@Module({
    imports: [TypeOrmModule.forFeature([Marque])],
    controllers: [MarqueController],
    providers: [MarqueService],
    exports: [MarqueService],
})
export class MarqueModule { } 