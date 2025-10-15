import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Parametres } from './entities/parametres.entity';

import { Agence } from '../agence/entities/agence.entity';
import { UpdateParametresDto } from './dtos/update-parametres.dto';
import { CreateParametresDto } from './dtos/create-parametres.dto';

@Injectable()
export class ParametresService {
  constructor(
    @InjectRepository(Parametres)
    private parametresRepository: Repository<Parametres>,

    @InjectRepository(Agence)
    private agenceRepository: Repository<Agence>,
  ) {}

  // Créer un paramètre pour une agence
  async create(createParametresDto: CreateParametresDto): Promise<Parametres> {
    const agence = await this.agenceRepository.findOne({ where: { id: createParametresDto.agenceId } });

    if (!agence) {
      throw new Error('Agence non trouvée');
    }

    const newParametres = this.parametresRepository.create({
      ...createParametresDto,
      agence,
    });

    return await this.parametresRepository.save(newParametres);
  }

  // Obtenir tous les paramètres
  async findAll(): Promise<Parametres[]> {
    return await this.parametresRepository.find({ relations: ['agence'] });
  }

   // Obtenir un paramètre par ID avec gestion d'erreur
   async findOne(id: string): Promise<Parametres> {
    const parametres = await this.parametresRepository.findOne({ where: { id }, relations: ['agence'] });

    if (!parametres) {
      throw new NotFoundException('Paramètres non trouvés');
    }

    return parametres;
    }

  // Modifier un paramètre
  async update(id: string, updateParametresDto: UpdateParametresDto): Promise<Parametres> {
    await this.parametresRepository.update(id, updateParametresDto);
    return await this.findOne(id);
  }

  // Supprimer un paramètre
  async remove(id: string): Promise<void> {
    await this.parametresRepository.delete(id);
  }
}
