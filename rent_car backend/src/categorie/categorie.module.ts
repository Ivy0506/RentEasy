import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategorieService } from './categorie.service';
import { CategorieController } from './categorie.controller';
import { Categorie } from './entites/categorie.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Categorie])],
  providers: [CategorieService],
  controllers: [CategorieController],
})
export class CategorieModule {}
