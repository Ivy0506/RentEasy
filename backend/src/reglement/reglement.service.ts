import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reglement, MethodePaiement, StatusPaiement } from './entities/reglement.entity';
import { CreateReglementDto } from './dto/create-reglement.dto';
import { UpdateReglementDto } from './dto/update-reglement.dto';
import { Reservation, ReservationStatus } from 'src/reservation/entities/reservation.entity';
import { User } from 'src/users/entities/user.entity';
import { Role } from 'src/roles/roles.enum';
import { Agence } from 'src/agence/entities/agence.entity';

@Injectable()
export class ReglementService {
  constructor(
    @InjectRepository(Reglement)
    private reglementRepository: Repository<Reglement>,

    @InjectRepository(Reservation)
    private reservationRepository: Repository<Reservation>,

    @InjectRepository(User)
    private userRepository: Repository<User>,

    @InjectRepository(Agence)
    private agenceRepository: Repository<Agence>
  ) { }

  async create(createReglementDto: CreateReglementDto, userId: string): Promise<Reglement> {
    // Vérifier que la réservation existe et appartient à l'utilisateur
    const reservation = await this.reservationRepository.findOne({
      where: { id: createReglementDto.reservationId },
      relations: ['client', 'vehicule', 'vehicule.agence']
    });

    if (!reservation) {
      throw new NotFoundException(`Réservation avec l'ID ${createReglementDto.reservationId} non trouvée`);
    }

    if (reservation.client.id !== userId) {
      throw new ForbiddenException('Vous ne pouvez pas effectuer de paiement pour une réservation qui ne vous appartient pas');
    }

    // Vérifier si le paiement a déjà été effectué
    if (reservation.statut === ReservationStatus.APPROUVEE) {
      throw new BadRequestException('Cette réservation a déjà été payée');
    }

    // Créer le paiement
    const reglement = this.reglementRepository.create({
      reservation,
      date: new Date(),
      montant: reservation.prixTotal,
      methode: MethodePaiement.CARTE,
      status: StatusPaiement.EN_ATTENTE
    });

    // Ajouter les informations de carte
    if (createReglementDto.numeroCarte) {
      reglement.numeroCarte = '****' + createReglementDto.numeroCarte.slice(-4);
    }

    reglement.titulaireCarte = createReglementDto.titulaireCarte;
    reglement.dateExpiration = createReglementDto.dateExpiration;

    // Pour les paiements par carte, considérer comme effectué immédiatement
    reglement.status = StatusPaiement.EFFECTUE;

    // Mettre à jour le statut de la réservation
    reservation.statut = ReservationStatus.APPROUVEE;
    await this.reservationRepository.save(reservation);

    // Sauvegarder et retourner le règlement
    return await this.reglementRepository.save(reglement);
  }

  async findAll(): Promise<Reglement[]> {
    return await this.reglementRepository.find({
      relations: ['reservation', 'reservation.client', 'reservation.vehicule', 'reservation.vehicule.agence']
    });
  }

  async findClientReglements(userId: string): Promise<Reglement[]> {
    return await this.reglementRepository.find({
      where: { reservation: { client: { id: userId } } },
      relations: ['reservation', 'reservation.vehicule', 'reservation.vehicule.agence']
    });
  }

  async findAgenceReglements(adminId: string): Promise<Reglement[]> {
    // Trouver l'agence dont l'utilisateur est administrateur
    const agence = await this.agenceRepository.findOne({
      where: { adminAgence: { id: adminId } }
    });

    if (!agence) {
      throw new NotFoundException('Agence non trouvée pour cet administrateur');
    }

    // Trouver tous les paiements liés aux réservations dont les véhicules appartiennent à cette agence
    return await this.reglementRepository.find({
      where: { reservation: { vehicule: { agence: { id: agence.id } } } },
      relations: ['reservation', 'reservation.client', 'reservation.vehicule', 'reservation.vehicule.agence']
    });
  }

  async findOne(id: number): Promise<Reglement> {
    const reglement = await this.reglementRepository.findOne({
      where: { id },
      relations: ['reservation', 'reservation.client', 'reservation.vehicule', 'reservation.vehicule.agence']
    });

    if (!reglement) {
      throw new NotFoundException('Règlement introuvable');
    }

    return reglement;
  }

  async findOneWithAccess(id: number, userId: string): Promise<Reglement> {
    const reglement = await this.findOne(id);
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    // Si c'est un client, il peut voir uniquement ses propres paiements
    if (user.role === Role.CLIENT && reglement.reservation.client.id !== userId) {
      throw new ForbiddenException('Vous n\'avez pas le droit d\'accéder à ce paiement');
    }

    // Si c'est un admin d'agence, il peut voir uniquement les paiements liés à son agence
    if (user.role === Role.ADMIN_AGENCE) {
      const agence = await this.agenceRepository.findOne({
        where: { adminAgence: { id: userId } }
      });

      if (!agence || reglement.reservation.vehicule.agence.id !== agence.id) {
        throw new ForbiddenException('Ce paiement n\'est pas lié à votre agence');
      }
    }

    return reglement;
  }

  async update(id: number, updateReglementDto: UpdateReglementDto): Promise<Reglement> {
    const reglement = await this.findOne(id);
    Object.assign(reglement, updateReglementDto);
    return await this.reglementRepository.save(reglement);
  }

  async updateWithAccess(id: number, updateReglementDto: UpdateReglementDto, userId: string): Promise<Reglement> {
    const reglement = await this.findOneWithAccess(id, userId);
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    // Seuls les admins peuvent modifier un paiement
    if (user.role === Role.CLIENT) {
      throw new ForbiddenException('Les clients ne peuvent pas modifier les paiements');
    }

    // Si c'est un admin d'agence, vérifier si le paiement est lié à son agence
    if (user.role === Role.ADMIN_AGENCE) {
      const agence = await this.agenceRepository.findOne({
        where: { adminAgence: { id: userId } }
      });

      if (!agence || reglement.reservation.vehicule.agence.id !== agence.id) {
        throw new ForbiddenException('Ce paiement n\'est pas lié à votre agence');
      }
    }

    Object.assign(reglement, updateReglementDto);
    return await this.reglementRepository.save(reglement);
  }

  async remove(id: number): Promise<void> {
    const reglement = await this.findOne(id);
    await this.reglementRepository.remove(reglement);
  }

  async effectuerPaiement(id: number, userId: string): Promise<Reglement> {
    const reglement = await this.findOneWithAccess(id, userId);
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    // Vérifier si le paiement est déjà effectué
    if (reglement.status === StatusPaiement.EFFECTUE) {
      throw new BadRequestException('Ce paiement a déjà été effectué');
    }

    // Vérifier si l'utilisateur est autorisé à effectuer ce paiement
    if (user.role === Role.ADMIN_AGENCE) {
      const agence = await this.agenceRepository.findOne({
        where: { adminAgence: { id: userId } }
      });

      if (!agence || reglement.reservation.vehicule.agence.id !== agence.id) {
        throw new ForbiddenException('Ce paiement n\'est pas lié à votre agence');
      }
    }

    // Mettre à jour le statut du paiement
    reglement.status = StatusPaiement.EFFECTUE;

    // Mettre à jour le statut de la réservation
    const reservation = reglement.reservation;
    reservation.statut = ReservationStatus.APPROUVEE;
    await this.reservationRepository.save(reservation);

    // Sauvegarder et retourner le paiement mis à jour
    return await this.reglementRepository.save(reglement);
  }
}
