import { Injectable, ForbiddenException, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Avis } from './entities/avis.entity';
import { CreateAvisDto } from './dtos/create-avis.dto';
import { UpdateAvisDto } from './dtos/update-avis.dto';
import { User } from 'src/users/entities/user.entity';
import { Agence } from 'src/agence/entities/agence.entity';
import { Reservation } from 'src/reservation/entities/reservation.entity';

@Injectable()
export class AvisService {
  constructor(
    @InjectRepository(Avis)
    private avisRepository: Repository<Avis>, // Injection du repository Avis
    @InjectRepository(Agence)
    private agenceRepository: Repository<Agence>, // Injection du repository Agence
    @InjectRepository(Reservation)
    private reservationRepository: Repository<Reservation>,
  ) { }

  // Client: Ajouter un avis
  async ajouterAvisClient(user: User, dto: CreateAvisDto): Promise<Avis> {
    const avis = this.avisRepository.create({
      note: dto.note,
      commentaire: dto.commentaire,
      client: user,
      vehicule: { id: dto.vehiculeId } as any,
    });
    return this.avisRepository.save(avis);
  }

  // Client: Voir ses propres avis
  async getAvisByClient(clientId: string): Promise<Avis[]> {
    return this.avisRepository.find({ where: { client: { id: clientId } } });
  }

  // Récupérer les avis des véhicules d'une agence avec statistiques
  async getAgenceAvis(adminId: string) {
    try {
      // Trouver l'agence dont l'utilisateur est administrateur
      const agence = await this.agenceRepository.findOne({
        where: { adminAgence: { id: adminId } }
      });

      if (!agence) {
        throw new NotFoundException('Agence non trouvée pour cet administrateur');
      }

      // Récupérer tous les avis des véhicules de cette agence
      const avis = await this.avisRepository.find({
        where: { vehicule: { agence: { id: agence.id } } },
        relations: ['client', 'vehicule', 'vehicule.agence'],
        order: { createdAt: 'DESC' }
      });

      // Récupérer les réservations de l'agence
      const reservations = await this.reservationRepository.find({
        where: { vehicule: { agence: { id: agence.id } } },
        relations: ['vehicule', 'client']
      });

      // Calculer les statistiques des avis
      const totalAvis = avis.length;
      const moyenneNote = totalAvis > 0 
        ? avis.reduce((sum, avis) => sum + avis.note, 0) / totalAvis 
        : 0;

      // Calculer les statistiques des réservations
      const statsReservations = {
        total: reservations.length,
        en_attente: reservations.filter(r => r.statut === 'en_attente').length,
        pending_payment: reservations.filter(r => r.statut === 'pending_payment').length,
        approuvee: reservations.filter(r => r.statut === 'approuvee').length,
        annulee: reservations.filter(r => r.statut === 'annulee').length,
        terminee: reservations.filter(r => r.statut === 'terminee').length
      };

      // Grouper les avis par véhicule
      const avisParVehicule = avis.reduce((acc, avis) => {
        const vehiculeId = avis.vehicule.id;
        if (!acc[vehiculeId]) {
          acc[vehiculeId] = {
            vehicule: avis.vehicule,
            avis: [],
            moyenneNote: 0,
            totalAvis: 0,
            reservations: {
              total: 0,
              en_attente: 0,
              pending_payment: 0,
              approuvee: 0,
              annulee: 0,
              terminee: 0
            }
          };
        }
        acc[vehiculeId].avis.push(avis);
        acc[vehiculeId].totalAvis++;
        acc[vehiculeId].moyenneNote = acc[vehiculeId].avis.reduce((sum, a) => sum + a.note, 0) / acc[vehiculeId].totalAvis;

        // Ajouter les statistiques des réservations pour ce véhicule
        const vehiculeReservations = reservations.filter(r => r.vehicule.id === vehiculeId);
        acc[vehiculeId].reservations = {
          total: vehiculeReservations.length,
          en_attente: vehiculeReservations.filter(r => r.statut === 'en_attente').length,
          pending_payment: vehiculeReservations.filter(r => r.statut === 'pending_payment').length,
          approuvee: vehiculeReservations.filter(r => r.statut === 'approuvee').length,
          annulee: vehiculeReservations.filter(r => r.statut === 'annulee').length,
          terminee: vehiculeReservations.filter(r => r.statut === 'terminee').length
        };

        return acc;
      }, {});

      return {
        success: true,
        message: 'Avis et statistiques récupérés avec succès',
        data: {
          agenceId: agence.id,
          agenceNom: agence.nom,
          totalAvis,
          moyenneNote: Number(moyenneNote.toFixed(1)),
          statsReservations,
          avisParVehicule: Object.values(avisParVehicule),
          avis: avis.map(avis => ({
            id: avis.id,
            note: avis.note,
            commentaire: avis.commentaire,
            createdAt: avis.createdAt,
            client: {
              id: avis.client.id,
              nom: avis.client.nom,
              prenom: avis.client.prenom,
              email: avis.client.email
            },
            vehicule: {
              id: avis.vehicule.id,
              marque: avis.vehicule.marque,
              modele: avis.vehicule.modele,
              matricule: avis.vehicule.matricule
            }
          }))
        }
      };
    } catch (error) {
      console.error('Erreur lors de la récupération des avis de l\'agence:', error.message);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Erreur lors de la récupération des avis de l\'agence');
    }
  }

  // Client: Supprimer son propre avis
  async deleteAvisClient(clientId: string, avisId: number): Promise<void> {
    const avis = await this.avisRepository.findOne({ where: { id: avisId }, relations: ['client'] });
    if (!avis) throw new NotFoundException('Avis introuvable');
    if (avis.client.id !== clientId) throw new ForbiddenException('Non autorisé à supprimer cet avis');
    await this.avisRepository.remove(avis);
  }

  // Admin/SuperAdmin: Voir tous les avis
  async getAllAvis(): Promise<Avis[]> {
    return this.avisRepository.find();
  }

  // Admin/SuperAdmin: Supprimer n'importe quel avis
  async deleteAvisAdmin(avisId: number): Promise<void> {
    const avis = await this.avisRepository.findOne({ where: { id: avisId } });
    if (!avis) throw new NotFoundException('Avis introuvable');
    await this.avisRepository.remove(avis);
  }

  // Modifier un avis existant
  async modifierAvis(id: number, updateAvisDto: UpdateAvisDto): Promise<Avis> {
    const avis = await this.avisRepository.findOneBy({ id }); // Recherche de l'avis par ID
    if (!avis) {
      throw new Error('Avis introuvable'); // Gestion de l'erreur si l'avis n'existe pas
    }
    Object.assign(avis, updateAvisDto); // Mise à jour de l'avis
    return this.avisRepository.save(avis); // Sauvegarde de l'avis modifié
  }

  // Supprimer un avis
  async supprimerAvis(id: number): Promise<void> {
    const avis = await this.avisRepository.findOneBy({ id }); // Recherche de l'avis par ID
    if (!avis) {
      throw new Error('Avis introuvable'); // Gestion de l'erreur si l'avis n'existe pas
    }
    await this.avisRepository.remove(avis); // Suppression de l'avis
  }
}
