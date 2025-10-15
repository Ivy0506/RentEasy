import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reservation } from '../reservation/entities/reservation.entity';
import { Vehicule } from '../vehicule/entities/vehicule.entity';
import { User } from '../users/entities/user.entity';
// import { Avis } from '../avis/entities/avis.entity'; // décommente si tu as une entité Avis

@Injectable()
export class ActivityService {
  constructor(
    @InjectRepository(Reservation)
    private reservationRepo: Repository<Reservation>,
    @InjectRepository(Vehicule)
    private vehiculeRepo: Repository<Vehicule>,
    @InjectRepository(User)
    private userRepo: Repository<User>,
    // @InjectRepository(Avis)
    // private avisRepo: Repository<Avis>,
  ) {}

  async getRecentActivities(agenceId?: string) {
    // Réservations récentes (filtrage par agence via vehicule.agence.id)
    const reservationWhere = agenceId
      ? { vehicule: { agence: { id: agenceId } } }
      : {};
    const reservations = await this.reservationRepo.find({
      where: reservationWhere,
      order: { updatedAt: 'DESC' },
      take: 10,
      relations: ['client', 'vehicule', 'vehicule.marque', 'vehicule.modele', 'vehicule.agence'],
    });
    const reservationActivities = reservations.map(r => ({
      title: 'Nouvelle réservation',
      description: `Réservation par ${r.client?.prenom || 'un client'} pour le véhicule ${r.vehicule?.marque?.nom || ''} ${r.vehicule?.modele?.nom || ''}.`,
      time: r.updatedAt,
    }));

    // Véhicules ajoutés récemment
    const vehiculeWhere = agenceId ? { agence: { id: agenceId } } : {};
    const vehicules = await this.vehiculeRepo.find({
      where: vehiculeWhere,
      order: { id: 'DESC' },
      take: 10,
      relations: ['marque', 'modele', 'agence'],
    });
    const vehiculeActivities = vehicules.map(v => ({
      title: 'Nouveau véhicule ajouté',
      description: `${v.marque?.nom || ''} ${v.modele?.nom || ''} ajouté à l'agence ${v.agence?.nom || ''}.`,
      time: v.createdAt,
    }));

    // Nouveaux clients
    const userWhere = agenceId ? { agenceId } : {};
    const users = await this.userRepo.find({
      where: userWhere,
      order: { dateInscription: 'DESC' },
      take: 10,
    });
    const userActivities = users.map(u => ({
      title: 'Nouveau client',
      description: `${u.prenom} ${u.nom} a rejoint la plateforme.`,
      time: u.dateInscription,
    }));

    // // Nouveaux avis (décommente si tu as une entité Avis)
    // const avis = await this.avisRepo.find({
    //   where: agenceId ? { agenceId } : {},
    //   order: { createdAt: 'DESC' },
    //   take: 10,
    //   relations: ['user', 'vehicule'],
    // });
    // const avisActivities = avis.map(a => ({
    //   title: 'Nouvel avis',
    //   description: `${a.user?.prenom || 'Un utilisateur'} a laissé un avis sur ${a.vehicule?.marque?.nom || ''} ${a.vehicule?.modele?.nom || ''}.`,
    //   time: a.createdAt,
    // }));

    // Fusionner et trier toutes les activités par date décroissante (ou id pour les véhicules)
    const allActivities = [
      ...reservationActivities,
      ...vehiculeActivities,
      ...userActivities,
      // ...avisActivities,
    ];
    allActivities.sort((a, b) => {
      // Si time est une date, trier par date, sinon par id (pour les véhicules)
      if (typeof a.time === 'number' && typeof b.time === 'number') {
        return b.time - a.time;
      }
      return new Date(b.time).getTime() - new Date(a.time).getTime();
    });
    return allActivities.slice(0, 20); // Limite à 20 activités récentes
  }
} 