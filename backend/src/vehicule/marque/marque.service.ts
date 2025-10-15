import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Marque } from '../entities/marque.entity';
import { CreateMarqueDto } from './dto/create-marque.dto';
import { UpdateMarqueDto } from './dto/update-marque.dto';

@Injectable()
export class MarqueService {
    constructor(
        @InjectRepository(Marque)
        private marqueRepository: Repository<Marque>,
    ) { }

    async create(createMarqueDto: CreateMarqueDto): Promise<Marque> {
        // Check if a marque with the same name already exists
        const existingMarque = await this.marqueRepository.findOne({
            where: { nom: createMarqueDto.nom },
        });

        if (existingMarque) {
            throw new ConflictException(`Marque with name '${createMarqueDto.nom}' already exists.`);
        }

        const marque = this.marqueRepository.create(createMarqueDto);
        return this.marqueRepository.save(marque);
    }

    async findAll(): Promise<Marque[]> {
        return this.marqueRepository.find({
            relations: ['modeles'],
        });
    }

    async findOne(id: number): Promise<Marque> {
        const marque = await this.marqueRepository.findOne({
            where: { id },
            relations: ['modeles'],
        });

        if (!marque) {
            throw new NotFoundException(`Marque avec ID ${id} non trouvée`);
        }

        return marque;
    }

    async update(id: number, updateMarqueDto: UpdateMarqueDto): Promise<Marque> {
        const marque = await this.findOne(id);

        Object.assign(marque, updateMarqueDto);

        return this.marqueRepository.save(marque);
    }

    async remove(id: number): Promise<void> {
        const marque = await this.findOne(id);

        // Check if the marque has any associated modeles
        if (marque.modeles && marque.modeles.length > 0) {
            throw new ConflictException(`Cannot delete marque with ID ${id} because it has associated modeles. Please delete the modeles first.`);
        }

        await this.marqueRepository.remove(marque);
    }
} 