import { Injectable, NotFoundException, ForbiddenException, forwardRef, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateOptionDto } from './dto/create-options.dto';
import { UpdateOptionDto } from './dto/update-options.dto';
import { Option } from './entities/option.entity';
import { User } from 'src/users/entities/user.entity';
import { Agence } from 'src/agence/entities/agence.entity';

@Injectable()
export class OptionsService {
  constructor(
    @InjectRepository(Option)
    private optionRepository: Repository<Option>,

    @InjectRepository(User)
    private userRepository: Repository<User>,

    @InjectRepository(Agence)
    private agenceRepository: Repository<Agence>,
  ) { }

  async create(createOptionDto: CreateOptionDto): Promise<Option> {
    const option = new Option();
    option.nom = createOptionDto.nom;
    option.description = createOptionDto.description || '';
    option.tarif = createOptionDto.tarif;
    option.active = createOptionDto.active ?? true;

    if (createOptionDto.agenceId) {
      const agence = await this.agenceRepository.findOne({
        where: { id: createOptionDto.agenceId }
      });

      if (!agence) {
        throw new NotFoundException(`Agence with ID ${createOptionDto.agenceId} not found`);
      }

      option.agence = agence;
    }

    return await this.optionRepository.save(option);
  }

  async createForAgence(createOptionDto: CreateOptionDto, adminId: string): Promise<Option> {
    // Find the agence where the admin is assigned
    const admin = await this.userRepository.findOne({
      where: { id: adminId },
      relations: ['agences']
    });

    if (!admin) {
      throw new NotFoundException('Admin user not found');
    }

    const agence = await this.agenceRepository.findOne({
      where: { adminAgenceId: adminId }
    });

    if (!agence) {
      throw new ForbiddenException('You are not assigned to any agency as admin');
    }

    // Create option with the admin's agence
    const option = new Option();
    option.nom = createOptionDto.nom;
    option.description = createOptionDto.description || '';
    option.tarif = createOptionDto.tarif;
    option.active = createOptionDto.active ?? true;
    option.agence = agence;

    return await this.optionRepository.save(option);
  }

  async findAll(): Promise<Option[]> {
    return await this.optionRepository.find({ relations: ['agence'] });
  }

  async findByAgence(agenceId: string): Promise<Option[]> {
    const agence = await this.agenceRepository.findOne({
      where: { id: agenceId }
    });

    if (!agence) {
      throw new NotFoundException(`Agence with ID ${agenceId} not found`);
    }

    return await this.optionRepository.find({
      where: { agence: { id: agenceId } },
      relations: ['agence']
    });
  }

  async findOne(id: number): Promise<Option> {
    const option = await this.optionRepository.findOne({
      where: { id },
      relations: ['agence']
    });

    if (!option) {
      throw new NotFoundException('Option introuvable');
    }

    return option;
  }

  async update(id: number, updateOptionDto: UpdateOptionDto): Promise<Option> {
    const option = await this.findOne(id);

    // Handle agence update if agenceId is provided
    if (updateOptionDto.agenceId) {
      const agence = await this.agenceRepository.findOne({
        where: { id: updateOptionDto.agenceId }
      });

      if (!agence) {
        throw new NotFoundException(`Agence with ID ${updateOptionDto.agenceId} not found`);
      }

      option.agence = agence;
    }

    Object.assign(option, updateOptionDto);
    return await this.optionRepository.save(option);
  }

  async updateForAgence(id: number, updateOptionDto: UpdateOptionDto, adminId: string): Promise<Option> {
    const option = await this.findOne(id);

    // Find the admin's agence
    const agence = await this.agenceRepository.findOne({
      where: { adminAgenceId: adminId }
    });

    if (!agence) {
      throw new ForbiddenException('You are not assigned to any agency as admin');
    }

    // Verify the option belongs to admin's agence
    if (option.agence && option.agence.id !== agence.id) {
      throw new ForbiddenException('You do not have permission to modify this option');
    }

    // Prevent changing the agence through updateDto
    const { agenceId, ...updateData } = updateOptionDto;

    Object.assign(option, updateData);
    return await this.optionRepository.save(option);
  }

  async remove(id: number): Promise<void> {
    const option = await this.findOne(id);
    await this.optionRepository.remove(option);
  }

  async removeForAgence(id: number, adminId: string): Promise<void> {
    const option = await this.findOne(id);

    // Find the admin's agence
    const agence = await this.agenceRepository.findOne({
      where: { adminAgenceId: adminId }
    });

    if (!agence) {
      throw new ForbiddenException('You are not assigned to any agency as admin');
    }

    // Verify the option belongs to admin's agence
    if (option.agence && option.agence.id !== agence.id) {
      throw new ForbiddenException('You do not have permission to delete this option');
    }

    await this.optionRepository.remove(option);
  }
}
