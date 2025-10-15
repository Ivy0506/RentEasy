import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Promotion } from '../entites/promotions.entity';
import { CreatePromotionDto } from '../dto/create-promotions.dto';

@Injectable()
export class PromotionValidationService {
  constructor(
    @InjectRepository(Promotion)
    private readonly promotionRepository: Repository<Promotion>,
  ) {}

  async validatePromotionDates(createPromotionDto: CreatePromotionDto): Promise<void> {
    const { startDate, endDate } = createPromotionDto;
    const now = new Date();

    // Convert string dates to Date objects if they exist
    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;

    // Validate start date is not in the past
    if (start && start < now) {
      throw new BadRequestException('La date de début ne peut pas être dans le passé');
    }

    // Validate end date is not in the past
    if (end && end < now) {
      throw new BadRequestException('La date de fin ne peut pas être dans le passé');
    }

    // Validate start date is before end date
    if (start && end && start >= end) {
      throw new BadRequestException('La date de début doit être antérieure à la date de fin');
    }
  }

  async validateNoOverlappingPromotions(createPromotionDto: CreatePromotionDto): Promise<void> {
    const { vehiculeId, startDate, endDate } = createPromotionDto;

    // Find any existing active promotions for this vehicle
    const existingPromotions = await this.promotionRepository.find({
      where: {
        vehicule: { id: vehiculeId },
        status: 'actif',
        disponibilite: true,
      },
    });

    const newStart = startDate ? new Date(startDate) : null;
    const newEnd = endDate ? new Date(endDate) : null;

    // Check for overlapping promotions
    for (const existingPromo of existingPromotions) {
      const existingStart = existingPromo.startDate ? new Date(existingPromo.startDate) : null;
      const existingEnd = existingPromo.endDate ? new Date(existingPromo.endDate) : null;

      // Check if there's any overlap
      if (
        (newStart === null || existingEnd === null || newStart <= existingEnd) &&
        (newEnd === null || existingStart === null || newEnd >= existingStart)
      ) {
        throw new BadRequestException(
          'Ce véhicule a déjà une promotion active sur cette période',
        );
      }
    }
  }

  validateDiscountRate(pourcentage: number): void {
    if (pourcentage < 5 || pourcentage > 80) {
      throw new BadRequestException(
        'Le pourcentage de réduction doit être compris entre 5% et 80%',
      );
    }
  }

  validateTarget(createPromotionDto: CreatePromotionDto): void {
    const { vehiculeId, categorieId } = createPromotionDto;

    if (vehiculeId && categorieId) {
      throw new BadRequestException(
        'Une promotion ne peut pas cibler à la fois un véhicule et une catégorie',
      );
    }

    if (!vehiculeId && !categorieId) {
      throw new BadRequestException(
        'Une promotion doit cibler soit un véhicule, soit une catégorie',
      );
    }
  }
} 