import { Injectable, NotFoundException, ForbiddenException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vehicule } from './entities/vehicule.entity';
import { CreateVehicleDto } from './dto/create-vehicule.dto';
import { UpdateVehicleDto } from './dto/update-vehicule.dto';
import { Agence } from 'src/agence/entities/agence.entity';
import { Categorie } from 'src/categorie/entites/categorie.entity';
import { User } from 'src/users/entities/user.entity';
import { Role } from 'src/roles/roles.enum';
import { ModeleMarqueDto } from './dto/modele-marque.dto';
import { Modele } from './entities/modele.entity';
import { Marque } from './entities/marque.entity';

@Injectable()
export class VehiculeService {
  constructor(
    @InjectRepository(Vehicule)
    private readonly vehicleRepository: Repository<Vehicule>,

    @InjectRepository(Agence)
    private readonly agenceRepository: Repository<Agence>,

    @InjectRepository(Categorie)
    private readonly categorieRepository: Repository<Categorie>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    @InjectRepository(Modele)
    private readonly modeleRepository: Repository<Modele>,

    @InjectRepository(Marque)
    private readonly marqueRepository: Repository<Marque>,
  ) { }

  async findOne(id: number): Promise<Vehicule> {
    const vehicule = await this.vehicleRepository.findOne({
      where: { id },
      relations: ['agence', 'categorie', 'modele', 'modele.marque', 'marque', 'promotions']
    });
    if (!vehicule) {
      throw new NotFoundException(`Véhicule avec l'ID ${id} non trouvé`);
    }

    // Transform vehicle to include promotion information at the top level
    const activePromotion = vehicule.promotions?.find(p => p.disponibilite && p.status === 'actif');

    // Create a new object with all vehicle properties
    const transformedVehicle = {
      ...vehicule,
      hasPromotion: false,
      prixOriginal: vehicule.tarifJournalier,
      prixPromo: null,
      pourcentageReduction: null,
      promotionId: null
    };

    // If there's an active promotion, update the promotion fields
    if (activePromotion) {
      const prixPromo = this.calculateDiscountedPrice(vehicule.tarifJournalier, activePromotion.pourcentage);
      transformedVehicle.hasPromotion = true;
      transformedVehicle.prixPromo = prixPromo;
      transformedVehicle.pourcentageReduction = activePromotion.pourcentage;
      transformedVehicle.promotionId = activePromotion.id;
    }

    // Remove the promotions array from the response
    delete transformedVehicle.promotions;

    return transformedVehicle;
  }

  async create(createVehicleDto: CreateVehicleDto, userId: string): Promise<Vehicule> {
    const { categorieId, agenceId, modeleId, marqueId, ...data } = createVehicleDto;

    // Vérifier si agenceId est un UUID valide
    if (!this.isValidUUID(agenceId)) {
      throw new NotFoundException(`Format invalide pour Agence ID: ${agenceId}`);
    }

    // Vérifier si le matricule est déjà utilisé
    const existingVehicle = await this.vehicleRepository.findOne({
      where: { matricule: data.matricule }
    });

    if (existingVehicle) {
      throw new ConflictException(`Un véhicule avec le matricule ${data.matricule} existe déjà`);
    }

    // Récupérer l'utilisateur actuel
    const currentUser = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['agences']
    });

    if (!currentUser) {
      throw new NotFoundException(`Utilisateur avec l'ID ${userId} non trouvé`);
    }

    // Vérifier que l'utilisateur a le droit de créer un véhicule pour cette agence
    const agence = await this.agenceRepository.findOne({
      where: { id: agenceId },
      relations: ['adminAgence']
    });

    if (!agence) {
      throw new NotFoundException(`Agence ID ${agenceId} non trouvée`);
    }

    // Si l'utilisateur n'est pas SUPER_ADMIN et n'est pas l'administrateur de l'agence
    if (currentUser.role !== Role.SUPER_ADMIN &&
      (agence.adminAgence.id !== currentUser.id)) {
      throw new ForbiddenException(`Vous n'êtes pas autorisé à créer des véhicules pour cette agence`);
    }

    const categorie = await this.categorieRepository.findOne({ where: { id: categorieId } });
    if (!categorie) {
      throw new NotFoundException(`Catégorie ID ${categorieId} non trouvée`);
    }

    const modele = await this.modeleRepository.findOne({
      where: { id: modeleId },
      relations: ['marque']
    });
    if (!modele) {
      throw new NotFoundException(`Modèle ID ${modeleId} non trouvé`);
    }

    const marque = await this.marqueRepository.findOne({ where: { id: marqueId } });
    if (!marque) {
      throw new NotFoundException(`Marque ID ${marqueId} non trouvée`);
    }

    // Vérifier si le modèle appartient à la marque spécifiée
    if (modele.marque.id !== marqueId) {
      throw new ConflictException(`Le modèle ${modele.nom} n'appartient pas à la marque avec l'ID ${marqueId}`);
    }

    const vehicule = this.vehicleRepository.create({
      ...data,
      categorie,
      agence,
      modele,
      marque
    });
    return await this.vehicleRepository.save(vehicule);
  }

  async update(id: number, updateVehicleDto: UpdateVehicleDto, userId: string): Promise<Vehicule> {
    const vehicule = await this.vehicleRepository.findOne({
      where: { id },
      relations: ['agence', 'agence.adminAgence', 'categorie', 'modele', 'marque']
    });

    if (!vehicule) {
      throw new NotFoundException(`Véhicule avec l'ID ${id} non trouvé`);
    }

    // Vérifier si le matricule est mis à jour et s'il est déjà utilisé
    if (updateVehicleDto.matricule && updateVehicleDto.matricule !== vehicule.matricule) {
      const existingVehicle = await this.vehicleRepository.findOne({
        where: { matricule: updateVehicleDto.matricule }
      });

      if (existingVehicle) {
        throw new ConflictException(`Un véhicule avec le matricule ${updateVehicleDto.matricule} existe déjà`);
      }
    }

    // Récupérer l'utilisateur actuel
    const currentUser = await this.userRepository.findOne({
      where: { id: userId }
    });

    if (!currentUser) {
      throw new NotFoundException(`Utilisateur avec l'ID ${userId} non trouvé`);
    }

    // Vérifier que l'utilisateur a le droit de modifier ce véhicule
    if (currentUser.role !== Role.SUPER_ADMIN &&
      (vehicule.agence.adminAgence.id !== currentUser.id)) {
      throw new ForbiddenException(`Vous n'êtes pas autorisé à modifier ce véhicule`);
    }

    // Vérifier si l'agence est modifiée
    if (updateVehicleDto.agenceId && updateVehicleDto.agenceId !== vehicule.agence.id) {
      // Seul un SUPER_ADMIN peut changer l'agence d'un véhicule
      if (currentUser.role !== Role.SUPER_ADMIN) {
        throw new ForbiddenException(`Seul un super administrateur peut changer l'agence d'un véhicule`);
      }

      if (!this.isValidUUID(updateVehicleDto.agenceId)) {
        throw new NotFoundException(`Format invalide pour Agence ID: ${updateVehicleDto.agenceId}`);
      }

      const newAgence = await this.agenceRepository.findOne({ where: { id: updateVehicleDto.agenceId } });
      if (!newAgence) {
        throw new NotFoundException(`Agence ID ${updateVehicleDto.agenceId} non trouvée`);
      }

      vehicule.agence = newAgence;
    }

    // Vérifier si la catégorie est modifiée
    if (updateVehicleDto.categorieId && updateVehicleDto.categorieId !== vehicule.categorie.id) {
      const categorie = await this.categorieRepository.findOne({ where: { id: updateVehicleDto.categorieId } });
      if (!categorie) {
        throw new NotFoundException(`Catégorie ID ${updateVehicleDto.categorieId} non trouvée`);
      }
      vehicule.categorie = categorie;
    }

    // Vérifier si la marque est modifiée
    if (updateVehicleDto.marqueId && (!vehicule.marque || updateVehicleDto.marqueId !== vehicule.marque.id)) {
      const marque = await this.marqueRepository.findOne({ where: { id: updateVehicleDto.marqueId } });
      if (!marque) {
        throw new NotFoundException(`Marque ID ${updateVehicleDto.marqueId} non trouvée`);
      }
      vehicule.marque = marque;
    }

    // Vérifier si le modèle est modifié
    if (updateVehicleDto.modeleId && updateVehicleDto.modeleId !== vehicule.modele.id) {
      const modele = await this.modeleRepository.findOne({
        where: { id: updateVehicleDto.modeleId },
        relations: ['marque']
      });
      if (!modele) {
        throw new NotFoundException(`Modèle ID ${updateVehicleDto.modeleId} non trouvé`);
      }
      vehicule.modele = modele;

      // Si la marque n'est pas spécifiée, nous utilisons celle du modèle
      if (!updateVehicleDto.marqueId && modele.marque) {
        vehicule.marque = modele.marque;
      }
      // Si les deux sont spécifiés, vérifier la cohérence
      else if (updateVehicleDto.marqueId && modele.marque && modele.marque.id !== updateVehicleDto.marqueId) {
        throw new ConflictException(`Le modèle ${modele.nom} n'appartient pas à la marque avec l'ID ${updateVehicleDto.marqueId}`);
      }
    }

    // Mettre à jour les autres propriétés
    const { categorieId, agenceId, modeleId, marqueId, ...data } = updateVehicleDto;
    Object.assign(vehicule, data);

    return await this.vehicleRepository.save(vehicule);
  }

  async remove(id: number, userId: string): Promise<{ message: string }> {
    const vehicule = await this.vehicleRepository.findOne({
      where: { id },
      relations: ['agence', 'agence.adminAgence']
    });

    if (!vehicule) {
      throw new NotFoundException(`Véhicule avec l'ID ${id} non trouvé`);
    }

    // Récupérer l'utilisateur actuel
    const currentUser = await this.userRepository.findOne({
      where: { id: userId }
    });

    if (!currentUser) {
      throw new NotFoundException(`Utilisateur avec l'ID ${userId} non trouvé`);
    }

    // Vérifier que l'utilisateur a le droit de supprimer ce véhicule
    if (currentUser.role !== Role.SUPER_ADMIN &&
      (vehicule.agence.adminAgence.id !== currentUser.id)) {
      throw new ForbiddenException(`Vous n'êtes pas autorisé à supprimer ce véhicule`);
    }

    await this.vehicleRepository.remove(vehicule);
    return { message: `Véhicule avec l'ID ${id} supprimé avec succès` };
  }

  private isValidUUID(uuid: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uuid);
  }

  async findAll(agenceId?: string, userId?: string): Promise<Vehicule[]> {
    let vehicles: Vehicule[];

    // Si un agenceId est fourni, filtrer par agence
    if (agenceId) {
      vehicles = await this.vehicleRepository.find({
        where: { agence: { id: agenceId } },
        relations: ['agence', 'categorie', 'modele', 'modele.marque', 'marque', 'promotions']
      });
    }
    // Si userId est fourni, vérifier le rôle de l'utilisateur
    else if (userId) {
      const user = await this.userRepository.findOne({
        where: { id: userId },
        relations: ['agences']
      });

      if (!user) {
        throw new NotFoundException(`Utilisateur avec l'ID ${userId} non trouvé`);
      }

      // Si c'est un admin d'agence, ne montrer que les véhicules de son agence
      if (user.role === Role.ADMIN_AGENCE && user.agences.length > 0) {
        const agenceIds = user.agences.map(agence => agence.id);
        vehicles = await this.vehicleRepository.find({
          where: { agence: { id: agenceIds[0] } },
          relations: ['agence', 'categorie', 'modele', 'modele.marque', 'marque', 'promotions']
        });
      } else {
        vehicles = await this.vehicleRepository.find({
          relations: ['agence', 'categorie', 'modele', 'modele.marque', 'marque', 'promotions']
        });
      }
    } else {
      // Sinon, retourner tous les véhicules
      vehicles = await this.vehicleRepository.find({
        relations: ['agence', 'categorie', 'modele', 'modele.marque', 'marque', 'promotions']
      });
    }

    // Transform vehicles to include promotion information at the top level
    return vehicles.map(vehicle => {
      const activePromotion = vehicle.promotions?.find(p => p.disponibilite && p.status === 'actif');

      // Create a new object with all vehicle properties
      const transformedVehicle = {
        ...vehicle,
        hasPromotion: false,
        prixOriginal: vehicle.tarifJournalier,
        prixPromo: null,
        pourcentageReduction: null,
        promotionId: null
      };

      // If there's an active promotion, update the promotion fields
      if (activePromotion) {
        const prixPromo = this.calculateDiscountedPrice(vehicle.tarifJournalier, activePromotion.pourcentage);
        transformedVehicle.hasPromotion = true;
        transformedVehicle.prixPromo = prixPromo;
        transformedVehicle.pourcentageReduction = activePromotion.pourcentage;
        transformedVehicle.promotionId = activePromotion.id;
      }

      // Remove the promotions array from the response
      delete transformedVehicle.promotions;

      return transformedVehicle;
    });
  }

  // Helper method to calculate discounted price
  private calculateDiscountedPrice(prixOriginal: number, pourcentage: number): number {
    if (pourcentage < 0 || pourcentage > 100) {
      throw new Error(`Pourcentage de réduction invalide: ${pourcentage}. Il doit être entre 0 et 100.`);
    }
    const reduction = (prixOriginal * pourcentage) / 100;
    const prixReduit = prixOriginal - reduction;
    return Number(prixReduit.toFixed(2));
  }

  /** Renvoie toutes les catégories (nom) */
  async findCategories(): Promise<string[]> {
    const cats = await this.categorieRepository.find();
    return cats.map(c => c.nom);              // ou la propriété qui contient le libellé
  }

  /** Renvoie toutes les marques distinctes */
  async findMarques(): Promise<Marque[]> {
    return this.marqueRepository.find({
      where: { active: true },
      order: { nom: 'ASC' }
    });
  }

  /** Renvoie tous les modèles distincts */
  async findModeles(): Promise<Modele[]> {
    return this.modeleRepository.find({
      where: { active: true },
      relations: ['marque'],
      order: { nom: 'ASC' }
    });
  }

  /** Renvoie tous les modèles distincts d'une marque spécifique */
  async findModelesByMarque(marqueId: number): Promise<Modele[]> {
    return this.modeleRepository.find({
      where: {
        marque: { id: marqueId },
        active: true
      },
      order: { nom: 'ASC' }
    });
  }

  /** Renvoie toutes les couleurs distinctes */
  async findCouleurs(): Promise<string[]> {
    const all = await this.vehicleRepository.find();
    return Array.from(new Set(all.map(v => v.couleur)));
  }

  // Méthode pour obtenir tous les véhicules d'une agence
  async findByAgence(agenceId: string): Promise<Vehicule[]> {
    if (!this.isValidUUID(agenceId)) {
      throw new NotFoundException(`Format invalide pour Agence ID: ${agenceId}`);
    }

    const agence = await this.agenceRepository.findOne({ where: { id: agenceId } });
    if (!agence) {
      throw new NotFoundException(`Agence ID ${agenceId} non trouvée`);
    }

    const vehicles = await this.vehicleRepository.find({
      where: { agence: { id: agenceId } },
      relations: ['categorie', 'agence', 'modele', 'modele.marque', 'marque', 'promotions'],
    });

    // Transform vehicles to include promotion information at the top level
    return vehicles.map(vehicle => {
      const activePromotion = vehicle.promotions?.find(p => p.disponibilite && p.status === 'actif');

      // Create a new object with all vehicle properties
      const transformedVehicle = {
        ...vehicle,
        hasPromotion: false,
        prixOriginal: vehicle.tarifJournalier,
        prixPromo: null,
        pourcentageReduction: null,
        promotionId: null
      };

      // If there's an active promotion, update the promotion fields
      if (activePromotion) {
        const prixPromo = this.calculateDiscountedPrice(vehicle.tarifJournalier, activePromotion.pourcentage);
        transformedVehicle.hasPromotion = true;
        transformedVehicle.prixPromo = prixPromo;
        transformedVehicle.pourcentageReduction = activePromotion.pourcentage;
        transformedVehicle.promotionId = activePromotion.id;
      }

      // Remove the promotions array from the response
      delete transformedVehicle.promotions;

      return transformedVehicle;
    });
  }

  // Méthode pour mettre à jour uniquement l'image d'un véhicule
  async updateImage(id: number, imageUrl: string, userId: string): Promise<Vehicule> {
    const vehicule = await this.vehicleRepository.findOne({
      where: { id },
      relations: ['agence', 'agence.adminAgence']
    });

    if (!vehicule) {
      throw new NotFoundException(`Véhicule avec l'ID ${id} non trouvé`);
    }

    // Récupérer l'utilisateur actuel
    const currentUser = await this.userRepository.findOne({
      where: { id: userId }
    });

    if (!currentUser) {
      throw new NotFoundException(`Utilisateur avec l'ID ${userId} non trouvé`);
    }

    // Vérifier que l'utilisateur a le droit de modifier ce véhicule
    if (currentUser.role !== Role.SUPER_ADMIN &&
      (vehicule.agence.adminAgence.id !== currentUser.id)) {
      throw new ForbiddenException(`Vous n'êtes pas autorisé à modifier ce véhicule`);
    }

    // Mettre à jour l'image
    vehicule.imageUrl = imageUrl;

    return await this.vehicleRepository.save(vehicule);
  }

  /** Renvoie tous les modèles associés à leur marque */
  async findModelesWithMarques(): Promise<ModeleMarqueDto[]> {
    const modeles = await this.modeleRepository.find({
      where: { active: true },
      relations: ['marque'],
      order: {
        marque: { nom: 'ASC' },
        nom: 'ASC'
      }
    });

    return modeles.map(modele => ({
      marque: modele.marque.nom,
      modele: modele.nom
    }));
  }

  /** Renvoie tous les véhicules d'une catégorie spécifique */
  async findByCategorie(categorieId: number): Promise<Vehicule[]> {
    const categorie = await this.categorieRepository.findOne({
      where: { id: categorieId }
    });

    if (!categorie) {
      throw new NotFoundException(`Catégorie avec ID ${categorieId} non trouvée`);
    }

    const vehicles = await this.vehicleRepository.find({
      where: { categorie: { id: categorieId } },
      relations: ['agence', 'categorie', 'modele', 'modele.marque', 'marque', 'promotions']
    });

    // Transform vehicles to include promotion information at the top level
    return vehicles.map(vehicle => {
      const activePromotion = vehicle.promotions?.find(p => p.disponibilite && p.status === 'actif');

      // Create a new object with all vehicle properties
      const transformedVehicle = {
        ...vehicle,
        hasPromotion: false,
        prixOriginal: vehicle.tarifJournalier,
        prixPromo: null,
        pourcentageReduction: null,
        promotionId: null
      };

      // If there's an active promotion, update the promotion fields
      if (activePromotion) {
        const prixPromo = this.calculateDiscountedPrice(vehicle.tarifJournalier, activePromotion.pourcentage);
        transformedVehicle.hasPromotion = true;
        transformedVehicle.prixPromo = prixPromo;
        transformedVehicle.pourcentageReduction = activePromotion.pourcentage;
        transformedVehicle.promotionId = activePromotion.id;
      }

      // Remove the promotions array from the response
      delete transformedVehicle.promotions;

      return transformedVehicle;
    });
  }

  async rechercherVehiculesDisponibles(
    dateDebut: Date,
    dateFin: Date,
    agenceId: string,
  ): Promise<Vehicule[]> {
    // Validate UUID format
    if (!this.isValidUUID(agenceId)) {
      throw new BadRequestException(`Format invalide pour Agence ID: ${agenceId}`);
    }

    // Check if agency exists
    const agence = await this.agenceRepository.findOne({ where: { id: agenceId } });
    if (!agence) {
      throw new NotFoundException(`Agence avec l'ID ${agenceId} non trouvée`);
    }

    // Find all vehicles from the specified agency
    const vehicules = await this.vehicleRepository.find({
      where: { agence: { id: agenceId } },
      relations: ['reservations', 'agence', 'categorie', 'modele', 'marque', 'promotions'],
    });

    // Filter vehicles that are available during the specified period
    const availableVehicles = vehicules.filter(vehicule => {
      // Check if the vehicle has any reservations that overlap with the requested period
      const hasOverlappingReservation = vehicule.reservations.some(reservation => {
        const reservationStart = new Date(reservation.dateDebut);
        const reservationEnd = new Date(reservation.dateFin);

        // Check if the reservation overlaps with the requested period
        return (
          (dateDebut >= reservationStart && dateDebut <= reservationEnd) ||
          (dateFin >= reservationStart && dateFin <= reservationEnd) ||
          (dateDebut <= reservationStart && dateFin >= reservationEnd)
        );
      });

      // Return true if the vehicle is available and has no overlapping reservations
      return vehicule.disponible && !hasOverlappingReservation;
    });

    // Transform vehicles to include promotion information at the top level
    return availableVehicles.map(vehicle => {
      const activePromotion = vehicle.promotions?.find(p => p.disponibilite && p.status === 'actif');

      // Create a new object with all vehicle properties
      const transformedVehicle = {
        ...vehicle,
        hasPromotion: false,
        prixOriginal: vehicle.tarifJournalier,
        prixPromo: null,
        pourcentageReduction: null,
        promotionId: null
      };

      // If there's an active promotion, update the promotion fields
      if (activePromotion) {
        const prixPromo = this.calculateDiscountedPrice(vehicle.tarifJournalier, activePromotion.pourcentage);
        transformedVehicle.hasPromotion = true;
        transformedVehicle.prixPromo = prixPromo;
        transformedVehicle.pourcentageReduction = activePromotion.pourcentage;
        transformedVehicle.promotionId = activePromotion.id;
      }

      // Remove the promotions array from the response
      delete transformedVehicle.promotions;

      return transformedVehicle;
    });
  }
}
