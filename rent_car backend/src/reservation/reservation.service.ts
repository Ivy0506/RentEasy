import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  BadRequestException,
  ForbiddenException
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Reservation, ReservationStatus } from './entities/reservation.entity';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { UpdateReservationDto } from './dto/update-reservation.dto';
import { Vehicule } from 'src/vehicule/entities/vehicule.entity';
import { User } from 'src/users/entities/user.entity';
import { Reglement, MethodePaiement, StatusPaiement } from 'src/reglement/entities/reglement.entity';
import { Option } from 'src/options/entities/option.entity';
import { Role } from 'src/roles/roles.enum';
import { Agence } from 'src/agence/entities/agence.entity';
import { PromotionService } from 'src/promotions/promotions.service';
import { NotificationService } from 'src/notifications/notification.service';
import { NotificationType, NotificationRole } from 'src/notifications/entities/notification.entity';

@Injectable()
export class ReservationService {

  constructor(
    @InjectRepository(Reservation)
    private reservationRepository: Repository<Reservation>,

    @InjectRepository(User)
    private usersRepository: Repository<User>,

    @InjectRepository(Vehicule)
    private vehiculeRepository: Repository<Vehicule>,

    @InjectRepository(Reglement)
    private reglementRepository: Repository<Reglement>,

    @InjectRepository(Option)
    private optionRepository: Repository<Option>,

    @InjectRepository(Agence)
    private agenceRepository: Repository<Agence>,

    private promotionService: PromotionService,
    private notificationService: NotificationService,
  ) { }

  async addReservation(userId: string, createReservationDto: CreateReservationDto): Promise<Reservation> {
    try {
      console.log('🔍 Vérification userId:', userId);
      console.log('🔍 Vérification vehiculeId:', createReservationDto.vehiculeId);
      console.log('🔍 Vérification optionIds:', createReservationDto.optionIds);
      console.log('🔍 Méthode de paiement:', createReservationDto.methode);

      // Vérification de l'existence de l'utilisateur
      const user = await this.usersRepository.findOne({ where: { id: userId } });
      if (!user) {
        throw new NotFoundException('Utilisateur non trouvé');
      }

      // Vérification de l'existence du véhicule with relations
      const vehicule = await this.vehiculeRepository.findOne({ 
        where: { id: createReservationDto.vehiculeId },
        relations: ['agence', 'agence.adminAgence', 'marque', 'modele']
      });
      if (!vehicule) {
        throw new NotFoundException('Véhicule non trouvé');
      }

      // Vérification des dates de réservation pour éviter les chevauchements
      const dateDebut = new Date(createReservationDto.dateDebut);
      const dateFin = new Date(createReservationDto.dateFin);

      // Vérifier que la date de fin est postérieure à la date de début
      if (dateFin <= dateDebut) {
        throw new BadRequestException('La date de fin doit être postérieure à la date de début');
      }

      // Vérifier les chevauchements avec les réservations existantes
      const existingReservations = await this.reservationRepository.find({
        where: {
          vehicule: { id: vehicule.id },
          statut: In([ReservationStatus.PENDING_PAYMENT, ReservationStatus.APPROUVEE])
        }
      });

      // Vérifier si la nouvelle réservation chevauche une réservation existante
      const overlap = existingReservations.some(reservation => {
        const existingStart = new Date(reservation.dateDebut);
        const existingEnd = new Date(reservation.dateFin);

        // Chevauchement si:
        // (début1 <= fin2) ET (fin1 >= début2)
        return (dateDebut <= existingEnd && dateFin >= existingStart);
      });

      if (overlap) {
        throw new BadRequestException('Ce véhicule est déjà réservé pour cette période');
      }

      // Vérification des options si elles existent
      let options: Option[] = [];
      if (createReservationDto.optionIds && createReservationDto.optionIds.length > 0) {
        console.log('🔍 Recherche des options avec IDs:', createReservationDto.optionIds);

        if (!Array.isArray(createReservationDto.optionIds)) {
          throw new BadRequestException('optionIds doit être un tableau');
        }

        options = await this.optionRepository.findBy({
          id: In(createReservationDto.optionIds),
        });

        console.log(`🔍 Options trouvées: ${options.length}/${createReservationDto.optionIds.length}`);

        // Vérifier si toutes les options ont été trouvées
        if (options.length !== createReservationDto.optionIds.length) {
          const foundIds = options.map(option => option.id);
          const missingIds = createReservationDto.optionIds.filter(id => !foundIds.includes(id));
          throw new NotFoundException(`Options non trouvées pour les IDs: ${missingIds.join(', ')}`);
        }
      }

      // Calcul du nombre de jours de la réservation
      const nombreJours = Math.ceil((dateFin.getTime() - dateDebut.getTime()) / (1000 * 60 * 60 * 24));

      // Vérifier si une promotion est applicable
      const activePromotion = await this.promotionService.getActivePromotionForVehicule(vehicule.id);

      // Calcul du prix total avec ou sans promotion
      let prixVehicule = vehicule.tarifJournalier;
      let reductionAppliquee = false;
      let pourcentageReduction = 0;

      if (activePromotion) {
        console.log(`🔍 Promotion trouvée pour le véhicule ${vehicule.id}: ${activePromotion.pourcentage}% de réduction`);
        console.log(`💰 Prix original du véhicule: ${prixVehicule}€`);

        prixVehicule = this.promotionService.calculateDiscountedPrice(vehicule.tarifJournalier, activePromotion.pourcentage);
        reductionAppliquee = true;
        pourcentageReduction = activePromotion.pourcentage;

        console.log(`💰 Prix réduit calculé: ${prixVehicule}€ (réduction de ${activePromotion.pourcentage}%)`);
      } else {
        console.log(`🔍 Aucune promotion active trouvée pour le véhicule ${vehicule.id}`);
      }

      // Calcul du prix total
      let prixTotal = nombreJours * prixVehicule;

      // Ajouter le coût des options
      if (options.length > 0) {
        const optionsTotal = options.reduce((sum, option) =>
          sum + (option.tarif * nombreJours), 0);
        prixTotal += optionsTotal;
      }

      // Création de la réservation
      const reservation = this.reservationRepository.create({
        dateDebut: createReservationDto.dateDebut,
        dateFin: createReservationDto.dateFin,
        client: user,
        vehicule: vehicule,
        prixTotal: prixTotal,
        options: options,
        statut: ReservationStatus.PENDING_PAYMENT,
        reductionAppliquee: reductionAppliquee,
        pourcentageReduction: pourcentageReduction
      });

      console.log('💾 Sauvegarde de la réservation avec options:', options.map(o => o.id));

      // Sauvegarde de la réservation
      const savedReservation = await this.reservationRepository.save(reservation);

      console.log('✅ Réservation sauvegardée avec ID:', savedReservation.id);

      // Création du règlement lié à la réservation
      const reglement = this.reglementRepository.create({
        montant: prixTotal,
        methode: MethodePaiement.CARTE,
        status: StatusPaiement.EN_ATTENTE,
        reservation: savedReservation,
        date: new Date(),
      });

      // Sauvegarde du règlement
      await this.reglementRepository.save(reglement);

      // Create notifications
      // 1. Notify the agency admin
      if (vehicule.agence && vehicule.agence.adminAgence) {
        console.log('Creating notification for agency admin:', vehicule.agence.adminAgence.id);
        await this.notificationService.createNotification(
          vehicule.agence.adminAgence.id,
          NotificationType.NEW_AGENCY_RESERVATION,
          NotificationRole.AGENCY_ADMIN,
          'Nouvelle réservation',
          `Une nouvelle réservation a été créée pour le véhicule ${vehicule.marque?.nom} ${vehicule.modele?.nom}`,
          savedReservation.id.toString(),
          vehicule.agence.id
        );
      } else {
        console.log('No agency or admin found for vehicle:', vehicule.id);
      }

      // 2. Notify the client
      console.log('Creating notification for client:', user.id);
      await this.notificationService.createNotification(
        user.id,
        NotificationType.RESERVATION_CREATED,
        NotificationRole.CLIENT,
        'Réservation créée',
        `Votre réservation pour ${vehicule.marque?.nom} ${vehicule.modele?.nom} a été créée avec succès`,
        savedReservation.id.toString()
      );

      // 3. Notify super admin
      console.log('Creating notification for super admin');
      await this.notificationService.notifySuperAdmin(
        NotificationType.RESERVATION_CREATED,
        'Nouvelle réservation',
        `Une nouvelle réservation a été créée par ${user.nom} ${user.prenom}`,
        savedReservation.id.toString()
      );

      // Récupérer la réservation avec toutes les relations
      return await this.findOne(savedReservation.id);
    } catch (error) {
      console.error('❌ Erreur lors de l\'ajout de la réservation:', error.message);
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Erreur interne lors de l\'ajout de la réservation');
    }
  }

  // ✅ Récupérer toutes les réservations
  async findAll(): Promise<Reservation[]> {
    return await this.reservationRepository.find({
      relations: ['client', 'vehicule', 'reglements', 'options', 'options.agence'],
      loadRelationIds: false
    });
  }

  // ✅ Récupérer les réservations selon le rôle et l'identité de l'utilisateur
  async findAllByUserRole(userId: string): Promise<Reservation[]> {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
      relations: ['agences']
    });

    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    // Si c'est un client, retourner uniquement ses réservations
    if (user.role === Role.CLIENT) {
      return this.findReservationsByClient(userId);
    }

    // Si c'est un administrateur d'agence
    if (user.role === Role.ADMIN_AGENCE) {
      // Trouver l'agence dont l'utilisateur est administrateur
      const agence = await this.agenceRepository.findOne({
        where: { adminAgence: { id: userId } }
      });

      if (!agence) {
        throw new NotFoundException('Agence non trouvée pour cet administrateur');
      }

      return this.findReservationsByAgence(agence.id);
    }

    // Si c'est un super admin, retourner toutes les réservations
    if (user.role === Role.SUPER_ADMIN) {
      return this.findAll();
    }

    // Par défaut, empêcher l'accès
    throw new ForbiddenException('Vous n\'avez pas les droits pour accéder à ces réservations');
  }

  // ✅ Récupérer les réservations d'un client spécifique
  async findReservationsByClient(clientId: string): Promise<Reservation[]> {
    return await this.reservationRepository.find({
      where: { client: { id: clientId } },
      relations: ['client', 'vehicule', 'reglements', 'options', 'options.agence'],
      loadRelationIds: false
    });
  }

  // ✅ Récupérer les réservations d'une agence spécifique
  async findReservationsByAgence(agenceId: string): Promise<Reservation[]> {
    return await this.reservationRepository.find({
      where: { vehicule: { agence: { id: agenceId } } },
      relations: ['client', 'vehicule', 'vehicule.agence', 'reglements', 'options', 'options.agence'],
      loadRelationIds: false
    });
  }

  // ✅ Récupérer une seule réservation par ID avec vérification d'accès
  async findOneWithAccess(id: number, userId: string): Promise<Reservation> {
    const reservation = await this.reservationRepository.findOne({
      where: { id },
      relations: ['client', 'vehicule', 'vehicule.agence', 'reglements', 'options', 'options.agence'],
      loadRelationIds: false
    });

    if (!reservation) {
      throw new NotFoundException('Réservation introuvable');
    }

    // Vérifier l'utilisateur et ses droits d'accès
    const user = await this.usersRepository.findOne({
      where: { id: userId }
    });

    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    // Si c'est un client, il ne peut voir que ses propres réservations
    if (user.role === Role.CLIENT && reservation.client.id !== userId) {
      throw new ForbiddenException('Vous n\'avez pas le droit d\'accéder à cette réservation');
    }

    // Si c'est un admin d'agence, il ne peut voir que les réservations de son agence
    if (user.role === Role.ADMIN_AGENCE) {
      const agence = await this.agenceRepository.findOne({
        where: { adminAgence: { id: userId } }
      });

      if (!agence || reservation.vehicule.agence.id !== agence.id) {
        throw new ForbiddenException('Cette réservation n\'appartient pas à votre agence');
      }
    }

    return reservation;
  }

  // ✅ Récupérer une seule réservation par ID
  async findOne(id: number): Promise<Reservation> {
    const reservation = await this.reservationRepository.findOne({
      where: { id },
      relations: ['client', 'vehicule', 'reglements', 'options', 'options.agence'],
      loadRelationIds: false
    });
    if (!reservation) {
      throw new NotFoundException('Réservation introuvable');
    }
    return reservation;
  }

  // ✅ Mettre à jour une réservation
  async update(id: number, updateReservationDto: UpdateReservationDto): Promise<Reservation> {
    const reservation = await this.findOne(id);
    Object.assign(reservation, updateReservationDto);
    return await this.reservationRepository.save(reservation);
  }

  // ✅ Supprimer une réservation
  async remove(id: number): Promise<void> {
    const reservation = await this.findOne(id);
    await this.reservationRepository.remove(reservation);
  }


  // ✅ Calculer le tarif total de la réservation
  async calculerTarif(id: number): Promise<number> {
    const reservation = await this.findOne(id);

    const dateDebut = new Date(reservation.dateDebut);
    const dateFin = new Date(reservation.dateFin);
    const nombreJours = Math.ceil((dateFin.getTime() - dateDebut.getTime()) / (1000 * 60 * 60 * 24));

    // Vérifier si une promotion est applicable
    const activePromotion = await this.promotionService.getActivePromotionForVehicule(reservation.vehicule.id);

    // Tarif de base du véhicule (avec ou sans promotion)
    let tarifVehicule = reservation.vehicule.tarifJournalier;
    let reductionAppliquee = false;
    let pourcentageReduction = 0;

    if (activePromotion) {
      console.log(`🔍 Promotion trouvée pour le véhicule ${reservation.vehicule.id}: ${activePromotion.pourcentage}% de réduction`);
      console.log(`💰 Prix original du véhicule: ${tarifVehicule}€`);

      tarifVehicule = this.promotionService.calculateDiscountedPrice(reservation.vehicule.tarifJournalier, activePromotion.pourcentage);
      reductionAppliquee = true;
      pourcentageReduction = activePromotion.pourcentage;

      console.log(`💰 Prix réduit calculé: ${tarifVehicule}€ (réduction de ${activePromotion.pourcentage}%)`);
    } else {
      console.log(`🔍 Aucune promotion active trouvée pour le véhicule ${reservation.vehicule.id}`);
    }

    // Tarif total avec le tarif (éventuellement réduit) du véhicule
    let total = nombreJours * tarifVehicule;

    // Ajouter le coût des options (prix par jour × nombre de jours)
    if (reservation.options && reservation.options.length > 0) {
      const optionsTotal = reservation.options.reduce((sum, option) =>
        sum + (option.tarif * nombreJours), 0);
      total += optionsTotal;
    }

    // Mise à jour du prix total et des informations de réduction dans la réservation
    reservation.prixTotal = total;
    reservation.reductionAppliquee = reductionAppliquee;
    reservation.pourcentageReduction = pourcentageReduction;
    await this.reservationRepository.save(reservation);

    return total;
  }
  async updateStatus(id: number, status: ReservationStatus): Promise<Reservation> {
    const reservation = await this.reservationRepository.findOneBy({ id });
    if (!reservation) {
      throw new NotFoundException('Réservation introuvable');
    }
    reservation.statut = status;
    return this.reservationRepository.save(reservation);
  }

  // Récupérer les clients associés à une agence
  async getAgenceClients(adminAgenceId: string) {
    try {
      // Trouver l'agence dont l'utilisateur est administrateur
      const agence = await this.agenceRepository.findOne({
        where: { adminAgence: { id: adminAgenceId } }
      });

      if (!agence) {
        throw new NotFoundException('Agence non trouvée pour cet administrateur');
      }

      // Récupérer toutes les réservations liées à cette agence
      const reservations = await this.reservationRepository.find({
        where: { vehicule: { agence: { id: agence.id } } },
        relations: ['client', 'vehicule', 'vehicule.agence']
      });

      // Extraire les clients uniques des réservations
      const uniqueClients = new Map();

      reservations.forEach(reservation => {
        if (reservation.client && !uniqueClients.has(reservation.client.id)) {
          // Ne pas inclure le mot de passe dans la réponse
          const { motDePasse, ...clientData } = reservation.client;
          uniqueClients.set(reservation.client.id, clientData);
        }
      });

      // Convertir la Map en tableau
      const clients = Array.from(uniqueClients.values());

      // Ajouter des statistiques pour chaque client
      const clientsWithStats = clients.map(client => {
        const clientReservations = reservations.filter(r => r.client.id === client.id);
        return {
          ...client,
          reservationsCount: clientReservations.length,
          totalSpent: clientReservations.reduce((sum, r) => sum + (r.prixTotal || 0), 0),
          lastReservation: clientReservations.length > 0
            ? clientReservations.sort((a, b) =>
              new Date(b.dateDebut).getTime() - new Date(a.dateDebut).getTime())[0].dateDebut
            : null
        };
      });

      return {
        agenceId: agence.id,
        agenceNom: agence.nom,
        totalClients: clientsWithStats.length,
        clients: clientsWithStats
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      console.error('Erreur lors de la récupération des clients de l\'agence:', error);
      throw new InternalServerErrorException('Erreur lors de la récupération des clients');
    }
  }
}
