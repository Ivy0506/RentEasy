import { Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Categorie } from './entites/categorie.entity';
import { CreateCategorieDto } from './dto/create-categorie.dto';
import { UpdateCategorieDto } from './dto/update-categorie.dto';

@Injectable()
export class CategorieService {
  constructor(
    @InjectRepository(Categorie)
    private categorieRepository: Repository<Categorie>,
  ) {}

  async findAll(): Promise<Categorie[]> {
    return await this.categorieRepository.find();
  }

  async create(createCategorieDto: CreateCategorieDto): Promise<Categorie> {
    const categorie = this.categorieRepository.create(createCategorieDto);
    return this.categorieRepository.save(categorie);
  }

  async update(id: number, updateCategorieDto: UpdateCategorieDto): Promise<Categorie> {
    const categorie = await this.categorieRepository.findOne({ where: { id } });
    if (!categorie) {
      throw new NotFoundException(`Catégorie avec l'id ${id} non trouvée`);
    }

    const updated = Object.assign(categorie, updateCategorieDto);
    return this.categorieRepository.save(updated);
  }

  async delete(id: number): Promise<{ message: string }> {
    try {
      const result = await this.categorieRepository.delete(id);
      if (result.affected === 0) {
        throw new NotFoundException(`Catégorie avec l'id ${id} non trouvée`);
      }

      return { message: 'Catégorie supprimée avec succès' };
    } catch (error) {
      console.error("❌ Erreur de suppression :", error);
      throw new InternalServerErrorException("Impossible de supprimer la catégorie");
    }
  }
}