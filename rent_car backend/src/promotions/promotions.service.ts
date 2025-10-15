import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Vehicule } from 'src/vehicule/entities/vehicule.entity';
import { Promotion } from './entites/promotions.entity';
import { CreatePromotionDto } from './dto/create-promotions.dto';
import { UpdatePromotionDto } from './dto/update-promotions.dto';
import { User } from 'src/users/entities/user.entity';
import { VehiculeWithPromotion } from './interfaces/vehicule-with-promotion.interface';
import { Role } from 'src/roles/roles.enum';
import { PromotionValidationService } from './services/promotion-validation.service';
import { NotificationService } from 'src/notifications/notification.service';
import { NotificationType, NotificationRole } from 'src/notifications/entities/notification.entity';

@Injectable()
export class PromotionService {
  constructor(
    @InjectRepository(Promotion)
    private readonly promotionRepository: Repository<Promotion>,

    @InjectRepository(Vehicule)
    private readonly vehiculeRepository: Repository<Vehicule>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    private readonly validationService: PromotionValidationService,

    private readonly notificationService: NotificationService,

    //@InjectRepository(AdminAgence)
    //private readonly adminAgenceRepository: Repository<AdminAgence>,
  ) { }

  async creerPromo(createPromotionDto: CreatePromotionDto): Promise<Promotion> {
    const { vehiculeId, adminAgenceId, ...autres } = createPromotionDto;

    // Validate promotion constraints
    await this.validationService.validatePromotionDates(createPromotionDto);
    this.validationService.validateDiscountRate(createPromotionDto.pourcentage);
    this.validationService.validateTarget(createPromotionDto);

    // If targeting a vehicle, validate no overlapping promotions
    if (vehiculeId) {
      await this.validationService.validateNoOverlappingPromotions(createPromotionDto);
    }

    // Vérifier que le véhicule existe
    const vehicule = vehiculeId ? await this.vehiculeRepository.findOne({
      where: { id: vehiculeId },
      relations: ['agence']
    }) : null;

    if (vehiculeId && !vehicule) {
      throw new NotFoundException(`Véhicule avec l'ID ${vehiculeId} non trouvé`);
    }

    // Vérifier que l'admin agence existe
    const adminAgence = await this.userRepository.findOne({
      where: { id: adminAgenceId },
    });
    if (!adminAgence) {
      throw new NotFoundException(`Admin agence avec l'ID ${adminAgenceId} non trouvé`);
    }

    // Vérifier que l'admin est bien administrateur de l'agence du véhicule
    if (vehicule && vehicule.agence && vehicule.agence.adminAgence &&
      vehicule.agence.adminAgence.id !== adminAgenceId) {
      throw new ForbiddenException('Vous ne pouvez pas créer une promotion pour un véhicule qui n\'appartient pas à votre agence');
    }

    // Créer la promotion
    const promotion = this.promotionRepository.create({
      ...autres,
      vehicule,
      adminAgence,
    });

    // Sauvegarder la promotion
    const savedPromotion = await this.promotionRepository.save(promotion);

    // Notifier tous les clients
    const clients = await this.userRepository.find({ where: { role: Role.CLIENT, actif: true, isEmailConfirmed: true } });
    const title = 'Nouvelle promotion !';
    const message = vehicule ? `Une nouvelle promotion est disponible sur le véhicule ${vehicule.marque?.nom ?? ''} ${vehicule.modele?.nom ?? ''}`.trim() : 'Nouvelle promotion disponible !';
    
    for (const client of clients) {
      // Créer la notification dans l'app
      await this.notificationService.createNotification(
        client.id,
        NotificationType.AGENCY_PAYMENT_RECEIVED,
        NotificationRole.CLIENT,
        title,
        message,
        'promotion'
      );
      
      // Envoyer un email
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2c3e50;">🎉 ${title}</h2>
          <p style="color: #34495e; font-size: 16px;">Bonjour ${client.nom},</p>
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <p style="color: #2c3e50; font-size: 18px;">${message}</p>
            ${vehicule ? `
              <div style="margin-top: 15px;">
                <p style="color: #2c3e50;"><strong>Détails du véhicule :</strong></p>
                <ul style="list-style: none; padding: 0;">
                  <li>🚗 Marque : ${vehicule.marque?.nom ?? ''}</li>
                  <li>📝 Modèle : ${vehicule.modele?.nom ?? ''}</li>
                  <li>💰 Réduction : ${createPromotionDto.pourcentage}%</li>
                </ul>
              </div>
            ` : ''}
          </div>
          <p style="color: #7f8c8d;">Ne manquez pas cette opportunité ! Connectez-vous à votre compte pour en profiter.</p>
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; color: #95a5a6; font-size: 12px;">
            <p>Cet email a été envoyé automatiquement, merci de ne pas y répondre.</p>
          </div>
        </div>
      `;

      try {
        await this.notificationService.sendEmail(client.email, {
          subject: title,
          html: emailHtml
        });
      } catch (error) {
        console.error(`Erreur lors de l'envoi de l'email à ${client.email}:`, error);
        // On continue avec les autres clients même si un email échoue
      }
    }

    // Récupérer la promotion complète avec les relations nécessaires
    return await this.findOne(savedPromotion.id);
  }

  async modifierPromo(id: number, updatePromotionDto: UpdatePromotionDto): Promise<Promotion> {
    const promotion = await this.findOne(id);

    // Mettre à jour les propriétés
    Object.assign(promotion, updatePromotionDto);

    return await this.promotionRepository.save(promotion);
  }

  async modifierPromoForAgence(id: number, updatePromotionDto: UpdatePromotionDto, adminAgenceId: string): Promise<Promotion> {
    const promotion = await this.promotionRepository.findOne({
      where: { id },
      relations: ['adminAgence', 'vehicule', 'vehicule.agence']
    });

    if (!promotion) {
      throw new NotFoundException(`Promotion avec l'ID ${id} non trouvée`);
    }

    // Vérifier que l'admin agence est bien propriétaire de la promotion
    if (promotion.adminAgence.id !== adminAgenceId) {
      throw new ForbiddenException('Vous n\'êtes pas autorisé à modifier cette promotion');
    }

    // Mettre à jour les propriétés
    Object.assign(promotion, updatePromotionDto);

    return await this.promotionRepository.save(promotion);
  }

  async archiverPromo(id: number): Promise<Promotion> {
    const promotion = await this.findOne(id);

    promotion.disponibilite = false;
    promotion.status = 'archivé';

    return await this.promotionRepository.save(promotion);
  }

  async archiverPromoForAgence(id: number, adminAgenceId: string): Promise<Promotion> {
    const promotion = await this.promotionRepository.findOne({
      where: { id },
      relations: ['adminAgence', 'vehicule', 'vehicule.agence']
    });

    if (!promotion) {
      throw new NotFoundException(`Promotion avec l'ID ${id} non trouvée`);
    }

    // Vérifier que l'admin agence est bien propriétaire de la promotion
    if (promotion.adminAgence.id !== adminAgenceId) {
      throw new ForbiddenException('Vous n\'êtes pas autorisé à archiver cette promotion');
    }

    promotion.disponibilite = false;
    promotion.status = 'archivé';

    return await this.promotionRepository.save(promotion);
  }

  async findAll(): Promise<Promotion[]> {
    return await this.promotionRepository.find({
      where: { disponibilite: true },
      relations: ['vehicule', 'adminAgence'],
    });
  }

  async findOne(id: number): Promise<Promotion> {
    const promotion = await this.promotionRepository.findOne({
      where: { id },
      relations: ['vehicule', 'adminAgence', 'vehicule.agence'],
    });

    if (!promotion) {
      throw new NotFoundException(`Promotion avec l'ID ${id} non trouvée`);
    }

    return promotion;
  }

  /**
   * Calcule le prix avec réduction basé sur le pourcentage de la promotion
   * La valeur du pourcentage est entre 0 et 100, où 0 signifie pas de réduction et 100 signifie réduction totale.
   * Par exemple, si le prix original est de 100€ et le pourcentage est de 20%, le prix réduit sera de 80€.
   * 
   * @param prixOriginal Prix original
   * @param pourcentage Pourcentage de réduction (0-100)
   * @returns Prix après réduction
   */
  calculateDiscountedPrice(prixOriginal: number, pourcentage: number): number {
    // Validation du pourcentage
    if (pourcentage < 0 || pourcentage > 100) {
      throw new Error(`Pourcentage de réduction invalide: ${pourcentage}. Il doit être entre 0 et 100.`);
    }

    // Calcul de la réduction
    const reduction = (prixOriginal * pourcentage) / 100;

    // Calcul du prix réduit
    const prixReduit = prixOriginal - reduction;

    // Arrondir à 2 décimales et retourner comme nombre
    return Number(prixReduit.toFixed(2));
  }

  /**
   * Récupère la promotion active pour un véhicule donné
   * @param vehiculeId ID du véhicule
   * @returns Promotion active ou null
   */
  async getActivePromotionForVehicule(vehiculeId: number): Promise<Promotion | null> {
    const promotion = await this.promotionRepository.findOne({
      where: {
        vehicule: { id: vehiculeId },
        disponibilite: true,
        status: 'actif'
      },
      relations: ['vehicule']
    });

    return promotion;
  }

  /**
   * Récupère les détails d'un véhicule avec son prix promotionnel si applicable
   * @param vehiculeId ID du véhicule
   * @returns Détails du véhicule avec informations de promotion
   */
  async getVehiculeWithPromotionDetails(vehiculeId: number): Promise<VehiculeWithPromotion> {
    const vehicule = await this.vehiculeRepository.findOne({
      where: { id: vehiculeId }
    });

    if (!vehicule) {
      throw new NotFoundException(`Véhicule avec l'ID ${vehiculeId} non trouvé`);
    }

    const promotion = await this.getActivePromotionForVehicule(vehiculeId);

    if (!promotion) {
      return {
        ...vehicule,
        hasPromotion: false,
        prixOriginal: vehicule.tarifJournalier,
        prixPromo: null,
        pourcentageReduction: null
      };
    }

    const prixPromo = this.calculateDiscountedPrice(vehicule.tarifJournalier, promotion.pourcentage);

    return {
      ...vehicule,
      hasPromotion: true,
      prixOriginal: vehicule.tarifJournalier,
      prixPromo: prixPromo,
      pourcentageReduction: promotion.pourcentage,
      promotionId: promotion.id
    };
  }

  /**
   * Récupère tous les véhicules avec leurs prix promotionnels si applicable
   * @returns Liste des véhicules avec informations de promotion
   */
  async getAllVehiculesWithPromotions(): Promise<VehiculeWithPromotion[]> {
    const vehicules = await this.vehiculeRepository.find();
    const result: VehiculeWithPromotion[] = [];

    for (const vehicule of vehicules) {
      const promotion = await this.getActivePromotionForVehicule(vehicule.id);

      if (!promotion) {
        result.push({
          ...vehicule,
          hasPromotion: false,
          prixOriginal: vehicule.tarifJournalier,
          prixPromo: null,
          pourcentageReduction: null
        });
      } else {
        const prixPromo = this.calculateDiscountedPrice(vehicule.tarifJournalier, promotion.pourcentage);

        result.push({
          ...vehicule,
          hasPromotion: true,
          prixOriginal: vehicule.tarifJournalier,
          prixPromo: prixPromo,
          pourcentageReduction: promotion.pourcentage,
          promotionId: promotion.id
        });
      }
    }

    return result;
  }

  /**
   * Récupère tous les véhicules avec des promotions actives
   */
  async getVehiculesWithActivePromotions(): Promise<VehiculeWithPromotion[]> {
    const activePromotions = await this.promotionRepository.find({
      where: {
        disponibilite: true,
        status: 'actif'
      },
      relations: ['vehicule']
    });

    return activePromotions.map(promotion => ({
      ...promotion.vehicule,
      hasPromotion: true,
      prixOriginal: promotion.vehicule.tarifJournalier,
      prixPromo: this.calculateDiscountedPrice(promotion.vehicule.tarifJournalier, promotion.pourcentage),
      pourcentageReduction: promotion.pourcentage,
      promotionId: promotion.id
    }));
  }

  /**
   * Récupère les véhicules avec des promotions dans une fourchette de réduction
   */
  async getVehiculesByDiscountRange(
    minDiscount?: number,
    maxDiscount?: number
  ): Promise<VehiculeWithPromotion[]> {
    const query = this.promotionRepository.createQueryBuilder('promotion')
      .leftJoinAndSelect('promotion.vehicule', 'vehicule')
      .where('promotion.disponibilite = :disponibilite', { disponibilite: true })
      .andWhere('promotion.status = :status', { status: 'actif' });

    if (minDiscount !== undefined) {
      query.andWhere('promotion.pourcentage >= :minDiscount', { minDiscount });
    }

    if (maxDiscount !== undefined) {
      query.andWhere('promotion.pourcentage <= :maxDiscount', { maxDiscount });
    }

    const promotions = await query.getMany();

    return promotions.map(promotion => ({
      ...promotion.vehicule,
      hasPromotion: true,
      prixOriginal: promotion.vehicule.tarifJournalier,
      prixPromo: this.calculateDiscountedPrice(promotion.vehicule.tarifJournalier, promotion.pourcentage),
      pourcentageReduction: promotion.pourcentage,
      promotionId: promotion.id
    }));
  }

  /**
   * Récupère les meilleures offres (véhicules avec les plus grandes réductions)
   */
  async getBestDeals(limit: number = 10): Promise<VehiculeWithPromotion[]> {
    const promotions = await this.promotionRepository.find({
      where: {
        disponibilite: true,
        status: 'actif'
      },
      relations: ['vehicule'],
      order: {
        pourcentage: 'DESC'
      },
      take: limit
    });

    return promotions.map(promotion => ({
      ...promotion.vehicule,
      hasPromotion: true,
      prixOriginal: promotion.vehicule.tarifJournalier,
      prixPromo: this.calculateDiscountedPrice(promotion.vehicule.tarifJournalier, promotion.pourcentage),
      pourcentageReduction: promotion.pourcentage,
      promotionId: promotion.id
    }));
  }

  async deletePromotion(id: number, user: User): Promise<{ message: string }> {
    const promotion = await this.promotionRepository.findOne({
      where: { id },
      relations: ['adminAgence']
    });

    if (!promotion) {
      throw new NotFoundException(`Promotion avec l'ID ${id} non trouvée`);
    }

    // If admin agence, check ownership
    if (user.role === Role.ADMIN_AGENCE && promotion.adminAgence.id !== user.id) {
      throw new ForbiddenException('Vous n\'êtes pas autorisé à supprimer cette promotion');
    }

    await this.promotionRepository.remove(promotion);
    return { message: 'Promotion supprimée avec succès' };
  }

  async getAllPromotionsForVehicule(vehiculeId: number): Promise<Promotion[]> {
    return await this.promotionRepository.find({
      where: { vehicule: { id: vehiculeId } },
      relations: ['vehicule', 'adminAgence'],
    });
  }
}
