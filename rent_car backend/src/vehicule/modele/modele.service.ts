import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Modele } from '../entities/modele.entity';
import { CreateModeleDto } from './dto/create-modele.dto';
import { UpdateModeleDto } from './dto/update-modele.dto';
import { MarqueService } from '../marque/marque.service';

@Injectable()
export class ModeleService {
    constructor(
        @InjectRepository(Modele)
        private modeleRepository: Repository<Modele>,
        private marqueService: MarqueService,
    ) { }

    async create(createModeleDto: CreateModeleDto): Promise<Modele> {
        const { marqueId, nom, ...modeleData } = createModeleDto;

        // Check if a modele with the same name and marque already exists
        const existingModele = await this.modeleRepository.findOne({
            where: {
                nom: nom,
                marque: { id: marqueId }
            },
        });

        if (existingModele) {
            throw new ConflictException(`Modele with name '${nom}' and marque ID ${marqueId} already exists.`);
        }

        // Vérifier si la marque existe
        const marque = await this.marqueService.findOne(marqueId);

        const modele = this.modeleRepository.create({
            nom,
            ...modeleData,
            marque,
        });

        return this.modeleRepository.save(modele);
    }

    async findAll(): Promise<Modele[]> {
        return this.modeleRepository.find({
            relations: ['marque', 'vehicules'],
        });
    }

    async findAllByMarque(marqueId: number): Promise<Modele[]> {
        return this.modeleRepository.find({
            where: { marque: { id: marqueId } },
            relations: ['vehicules'],
        });
    }

    async findOne(id: number): Promise<Modele> {
        const modele = await this.modeleRepository.findOne({
            where: { id },
            relations: ['marque', 'vehicules'],
        });

        if (!modele) {
            throw new NotFoundException(`Modèle avec ID ${id} non trouvé`);
        }

        return modele;
    }

    async update(id: number, updateModeleDto: UpdateModeleDto): Promise<Modele> {
        const modele = await this.findOne(id);

        const { marqueId, ...modeleData } = updateModeleDto;

        if (marqueId) {
            const marque = await this.marqueService.findOne(marqueId);
            modele.marque = marque;
        }

        Object.assign(modele, modeleData);

        return this.modeleRepository.save(modele);
    }

    async remove(id: number): Promise<void> {
        const modele = await this.findOne(id);
        await this.modeleRepository.remove(modele);
    }
} 