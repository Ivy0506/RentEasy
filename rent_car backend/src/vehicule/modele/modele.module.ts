import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Modele } from '../entities/modele.entity';
import { ModeleController } from './modele.controller';
import { ModeleService } from './modele.service';
import { MarqueModule } from '../marque/marque.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([Modele]),
        MarqueModule,
    ],
    controllers: [ModeleController],
    providers: [ModeleService],
    exports: [ModeleService],
})
export class ModeleModule { } 