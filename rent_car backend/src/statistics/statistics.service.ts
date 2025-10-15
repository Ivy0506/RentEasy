import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, LessThan, Not, IsNull } from 'typeorm';
import { Vehicule } from '../vehicule/entities/vehicule.entity';
import { Reservation } from '../reservation/entities/reservation.entity';
import { User } from '../users/entities/user.entity';
import { Reglement } from '../reglement/entities/reglement.entity';
import { Agence } from '../agence/entities/agence.entity';
import { Avis } from '../avis/entities/avis.entity';
import { DashboardStatsDto, VehicleStatsDto, RevenueStatsDto } from './dto/statistics.dto';
import { SuperAdminStatsDto, AgencePerformanceDto, VehiclePerformanceDto, SystemStatusDto, AlertDto } from './dto/super-admin-stats.dto';
import { Role } from '../roles/roles.enum';
import { ActivityService } from '../activity/activity.service';

@Injectable()
export class StatisticsService {
  constructor(
    @InjectRepository(Vehicule)
    private vehiculeRepository: Repository<Vehicule>,
    @InjectRepository(Reservation)
    private reservationRepository: Repository<Reservation>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Reglement)
    private reglementRepository: Repository<Reglement>,
    @InjectRepository(Agence)
    private agenceRepository: Repository<Agence>,
    @InjectRepository(Avis)
    private avisRepository: Repository<Avis>,
    private readonly activityService: ActivityService,
  ) {}

  // Statistiques générales
  async getDashboardStats(agenceId?: string): Promise<DashboardStatsDto> {
    // Nombre total de véhicules disponibles
    const totalVehicles = await this.vehiculeRepository.count({
      where: agenceId ? { agence: { id: agenceId }, disponible: true } : { disponible: true }
    });

    // Nombre de clients actifs (ayant fait au moins une réservation)
    const activeClients = await this.userRepository
      .createQueryBuilder('user')
      .innerJoin('user.reservations', 'reservation')
      .innerJoin('reservation.vehicule', 'vehicule')
      .innerJoin('vehicule.agence', 'agence')
      .where(agenceId ? 'agence.id = :agenceId' : '1=1', { agenceId })
      .getCount();

    // Statistiques des réservations
    const reservations = await this.reservationRepository.find({
      where: agenceId ? { vehicule: { agence: { id: agenceId } } } : {},
      relations: ['vehicule', 'client']
    });

    const enAttenteReservations = reservations.filter(r => r.statut === 'en_attente').length;
    const pendingPaymentReservations = reservations.filter(r => r.statut === 'pending_payment').length;
    const approuveeReservations = reservations.filter(r => r.statut === 'approuvee').length;
    const annuleeReservations = reservations.filter(r => r.statut === 'annulee').length;
    const termineeReservations = reservations.filter(r => r.statut === 'terminee').length;

    // Revenus mensuels
    const currentDate = new Date();
    const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const lastDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);

    const monthlyPayments = await this.reglementRepository.find({
      where: {
        date: Between(firstDayOfMonth, lastDayOfMonth),
        ...(agenceId ? { reservation: { vehicule: { agence: { id: agenceId } } } } : {})
      },
      relations: ['reservation', 'reservation.vehicule', 'reservation.vehicule.agence']
    });

    const monthlyRevenue = monthlyPayments.reduce((sum, payment) => sum + payment.montant, 0);

    // Top 5 des véhicules les plus loués
    const topVehicles = await this.reservationRepository
      .createQueryBuilder('reservation')
      .innerJoin('reservation.vehicule', 'vehicule')
      .leftJoin('vehicule.marque', 'marque')
      .leftJoin('vehicule.modele', 'modele')
      .select('vehicule.id', 'id')
      .addSelect('COALESCE(marque.nom, \'Non renseigné\')', 'marque')
      .addSelect('COALESCE(modele.nom, \'Non renseigné\')', 'modele')
      .addSelect('COUNT(*)', 'rentalCount')
      .where(agenceId ? 'vehicule.agenceId = :agenceId' : '1=1', { agenceId })
      .groupBy('vehicule.id')
      .addGroupBy('marque.nom')
      .addGroupBy('modele.nom')
      .orderBy('"rentalCount"', 'DESC')
      .limit(5)
      .getRawMany();

    // Statistiques mensuelles des locations
    const monthlyRentals = await this.reservationRepository
      .createQueryBuilder('reservation')
      .select('DATE_TRUNC(\'month\', reservation.dateDebut)', 'month')
      .addSelect('COUNT(*)', 'count')
      .innerJoin('reservation.vehicule', 'vehicule')
      .innerJoin('vehicule.agence', 'agence')
      .where(agenceId ? 'agence.id = :agenceId' : '1=1', { agenceId })
      .groupBy('month')
      .orderBy('month', 'DESC')
      .limit(12)
      .getRawMany();

    return {
      totalVehicles,
      activeClients,
      reservations: {
        en_attente: enAttenteReservations,
        pending_payment: pendingPaymentReservations,
        approuvee: approuveeReservations,
        annulee: annuleeReservations,
        terminee: termineeReservations,
        total: reservations.length
      },
      monthlyRevenue,
      topVehicles,
      monthlyRentals
    };
  }

  // Statistiques détaillées des véhicules
  async getVehicleStats(agenceId?: string): Promise<VehicleStatsDto[]> {
    const vehicles = await this.vehiculeRepository.find({
      where: agenceId ? { agence: { id: agenceId } } : {},
      relations: ['marque', 'modele', 'categorie', 'reservations']
    });

    return vehicles.map(vehicle => ({
      id: vehicle.id.toString(),
      marque: vehicle.marque?.nom || '',
      modele: vehicle.modele?.nom || '',
      categorie: vehicle.categorie?.nom || '',
      totalRentals: vehicle.reservations?.length || 0,
      revenue: vehicle.reservations?.reduce((sum, r) => sum + (r.prixTotal || 0), 0) || 0,
      availability: vehicle.disponible ? 'Disponible' : 'Non disponible'
    }));
  }

  // Statistiques des revenus
  async getRevenueStats(agenceId?: string): Promise<RevenueStatsDto> {
    const payments = await this.reglementRepository.find({
      where: agenceId ? { reservation: { vehicule: { agence: { id: agenceId } } } } : {},
      relations: ['reservation', 'reservation.vehicule', 'reservation.vehicule.agence']
    });

    // Revenus par mois
    const monthlyRevenue = payments.reduce((acc, payment) => {
      const month = new Date(payment.date).toISOString().slice(0, 7);
      acc[month] = (acc[month] || 0) + payment.montant;
      return acc;
    }, {});

    // Revenus par catégorie de véhicule
    const revenueByCategory = payments.reduce((acc, payment) => {
      const category = payment.reservation.vehicule.categorie?.nom || 'Non catégorisé';
      acc[category] = (acc[category] || 0) + payment.montant;
      return acc;
    }, {});

    return {
      monthlyRevenue: { data: monthlyRevenue },
      revenueByCategory: { data: revenueByCategory },
      totalRevenue: payments.reduce((sum, payment) => sum + payment.montant, 0)
    };
  }

  // Statistiques du Super Admin
  async getSuperAdminStats(): Promise<SuperAdminStatsDto> {
    // --- User breakdown ---
    const users = await this.userRepository.find();
    const userRoleBreakdown = {
      total: users.length,
      clients: users.filter(u => u.role === Role.CLIENT).length,
      adminsAgence: users.filter(u => u.role === Role.ADMIN_AGENCE).length,
      superAdmins: users.filter(u => u.role === Role.SUPER_ADMIN).length,
    };
    const adminRoleCounts = [
      { role: 'SUPER_ADMIN', count: userRoleBreakdown.superAdmins },
      { role: 'ADMIN_AGENCE', count: userRoleBreakdown.adminsAgence },
      { role: 'CLIENT', count: userRoleBreakdown.clients },
    ];

    // --- Vehicle breakdown ---
    const vehicules = await this.vehiculeRepository.find({ relations: ['reservations', 'agence', 'categorie'] });
    const vehicleStatusBreakdown = {
      total: vehicules.length,
      available: vehicules.filter(v => v.disponible).length,
      rented: vehicules.filter(v => !v.disponible).length,
    };
    const vehicleAvailabilityChart = {
      available: vehicleStatusBreakdown.available,
      rented: vehicleStatusBreakdown.rented,
    };

    // --- Reservation breakdown ---
    const reservations = await this.reservationRepository.find({ relations: ['client', 'vehicule', 'vehicule.categorie'] });
    const now = new Date();
    const reservationStatusBreakdown = {
      total: reservations.length,
      upcoming: reservations.filter(r => new Date(r.dateDebut) > now && (r.statut === 'approuvee' || r.statut === 'pending_payment')).length,
      ongoing: reservations.filter(r => new Date(r.dateDebut) <= now && new Date(r.dateFin) >= now && (r.statut === 'approuvee' || r.statut === 'pending_payment')).length,
      completed: reservations.filter(r => r.statut === 'terminee').length,
      cancelled: reservations.filter(r => r.statut === 'annulee').length,
      pending: reservations.filter(r => r.statut === 'en_attente' || r.statut === 'pending_payment').length,
    };

    // --- Revenue breakdown ---
    const reglements = await this.reglementRepository.find({ relations: ['reservation', 'reservation.vehicule', 'reservation.vehicule.categorie', 'reservation.vehicule.agence'] });
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(today); weekStart.setDate(today.getDate() - today.getDay());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const yearStart = new Date(now.getFullYear(), 0, 1);
    const revenueBreakdown = {
      today: reglements.filter(r => r.date >= today).reduce((sum, r) => sum + r.montant, 0),
      week: reglements.filter(r => r.date >= weekStart).reduce((sum, r) => sum + r.montant, 0),
      month: reglements.filter(r => r.date >= monthStart).reduce((sum, r) => sum + r.montant, 0),
      year: reglements.filter(r => r.date >= yearStart).reduce((sum, r) => sum + r.montant, 0),
      byCategory: reglements.reduce((acc, r) => {
        const cat = r.reservation.vehicule.categorie?.nom || 'Non catégorisé';
        acc[cat] = (acc[cat] || 0) + r.montant;
        return acc;
      }, {}),
      byCity: reglements.reduce((acc, r) => {
        const city = r.reservation.vehicule.agence?.ville || 'Non renseigné';
        acc[city] = (acc[city] || 0) + r.montant;
        return acc;
      }, {}),
    };

    // --- Top clients ---
    const clientStats = users.filter(u => u.role === Role.CLIENT).map(u => {
      const userReservations = reservations.filter(r => r.client?.id === u.id);
      const totalSpent = reglements.filter(r => r.reservation.client?.id === u.id).reduce((sum, r) => sum + r.montant, 0);
      return {
        id: u.id,
        nom: u.nom + ' ' + u.prenom,
        email: u.email,
        bookings: userReservations.length,
        totalSpent,
      };
    });
    const topClients = clientStats.sort((a, b) => b.totalSpent - a.totalSpent).slice(0, 5);

    // --- Booking trends (last 30 days) ---
    const bookingTrends: any[] = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      const dateStr = date.toISOString().slice(0, 10);
      const count = reservations.filter(r => {
        if (!r.dateDebut) return false;
        let dateDebut: Date;
        if (r.dateDebut instanceof Date) {
          dateDebut = r.dateDebut;
        } else if (typeof r.dateDebut === 'string' || typeof r.dateDebut === 'number') {
          dateDebut = new Date(r.dateDebut);
        } else {
          return false;
        }
        if (isNaN(dateDebut.getTime())) return false;
        return dateDebut.toISOString().slice(0, 10) === dateStr;
      }).length;
      bookingTrends.push({ period: dateStr, count });
    }

    // --- Pending approvals ---
    const pendingApprovals = reservations.filter(r => r.statut === 'en_attente' || r.statut === 'pending_payment').map(r => ({
      id: r.id,
      clientName: r.client ? r.client.nom + ' ' + r.client.prenom : '',
      statut: r.statut,
      dateDebut: r.dateDebut,
      dateFin: r.dateFin,
    }));

    // --- Recent activities ---
    const recentActivities = await this.activityService.getRecentActivities();

    // --- Existing stats (topAgences, topVehicules, systemStatus, alertes, monthlyRevenue) ---
    // ... keep your previous logic for these ...
    // (copy from your previous implementation)

    // Statistiques globales
    const totalReservations = reservations.length;
    const totalClients = userRoleBreakdown.clients;
    const totalAgences = await this.agenceRepository.count();
    const revenusGlobaux = reglements.reduce((sum, reglement) => sum + reglement.montant, 0);

    // Performance des agences
    const agences = await this.agenceRepository.find({ relations: ['vehicules', 'adminAgence'] });
    const agencesPerformance: AgencePerformanceDto[] = await Promise.all(
      agences.map(async (agence) => {
        const reservationsAgence = reservations.filter(r => r.vehicule.agence?.id === agence.id);
        const reglementsAgence = reglements.filter(r => r.reservation.vehicule.agence?.id === agence.id);
        const chiffreAffaires = reglementsAgence.reduce((sum, reglement) => sum + reglement.montant, 0);
        const totalReservations = reservationsAgence.length;
        const tauxReservation = agence.vehicules.length > 0 
          ? (totalReservations / agence.vehicules.length) * 100 
          : 0;
        return {
          id: agence.id,
          nom: agence.nom,
          chiffreAffaires,
          totalReservations,
          tauxReservation
        };
      })
    );
    const topAgences = agencesPerformance.sort((a, b) => b.chiffreAffaires - a.chiffreAffaires).slice(0, 5);

    // Performance des véhicules
    const vehiculesPerformance: VehiclePerformanceDto[] = await Promise.all(
      vehicules.map(async (vehicule) => {
        const reservationsVehicule = reservations.filter(r => r.vehicule.id === vehicule.id);
        const revenus = reglements.filter(r => r.reservation.vehicule.id === vehicule.id).reduce((sum, r) => sum + r.montant, 0);
        const totalLocations = reservationsVehicule.length;
        const tauxUtilisation = totalLocations > 0 
          ? (totalLocations / 30) * 100 // Approximation sur 30 jours
          : 0;
        return {
          id: vehicule.id.toString(),
          marque: vehicule.marque?.nom || 'Non spécifié',
          modele: vehicule.modele?.nom || 'Non spécifié',
          totalLocations,
          revenus,
          tauxUtilisation
        };
      })
    );
    const topVehicules = vehiculesPerformance.sort((a, b) => b.totalLocations - a.totalLocations).slice(0, 5);

    // État du système
    const agencesActives = await this.agenceRepository.count({ where: { adminAgenceId: Not(IsNull()) } });
    const agencesInactives = await this.agenceRepository.count({ where: { adminAgenceId: IsNull() } });
    const vehiculesDisponibles = vehicleStatusBreakdown.available;
    const vehiculesIndisponibles = vehicleStatusBreakdown.rented;
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const nouveauxClients = users.filter(u => u.role === Role.CLIENT && u.dateInscription >= firstDayOfMonth).length;
    const systemStatus = {
      agencesActives,
      agencesInactives,
      vehiculesDisponibles,
      vehiculesIndisponibles,
      nouveauxClients
    };

    // Alertes (reuse your previous logic)
    const alertes: AlertDto[] = [];
    agencesPerformance
      .filter(agence => agence.tauxReservation < 30)
      .forEach(agence => {
        alertes.push({
          agenceId: agence.id,
          agenceNom: agence.nom,
          type: 'FAIBLE_RESERVATION',
          message: `Taux de réservation faible (${agence.tauxReservation.toFixed(1)}%)`,
          date: new Date()
        });
      });
    vehicules.filter(v => !v.disponible).forEach(vehicule => {
      alertes.push({
        agenceId: vehicule.agence.id,
        agenceNom: vehicule.agence.nom,
        type: 'VEHICULE_INDISPO',
        message: `Véhicule ${vehicule.marque?.nom} ${vehicule.modele?.nom} indisponible`,
        date: new Date()
      });
    });
    // (recent comments/avis alertes can be added here if needed)

    // Monthly revenue (reuse previous logic)
    const monthlyRevenue = reglements.reduce((acc, reglement) => {
      const month = new Date(reglement.date).toISOString().slice(0, 7);
      acc[month] = (acc[month] || 0) + reglement.montant;
      return acc;
    }, {});

    return {
      globalStats: {
        totalReservations,
        revenusGlobaux,
        totalAgences,
        totalClients
      },
      userRoleBreakdown,
      vehicleStatusBreakdown,
      reservationStatusBreakdown,
      revenueBreakdown,
      topClients,
      vehicleAvailabilityChart,
      bookingTrends,
      adminRoleCounts,
      recentActivities,
      pendingApprovals,
      topAgences,
      topVehicules,
      systemStatus,
      alertes,
      monthlyRevenue
    };
  }
} 