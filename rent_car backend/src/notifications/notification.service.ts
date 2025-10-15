import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from 'src/users/entities/user.entity';
import { Role } from 'src/roles/roles.enum';
import { Reservation } from 'src/reservation/entities/reservation.entity';
import * as nodemailer from 'nodemailer';
import { ConfigService } from '@nestjs/config';
import { Notification, NotificationType, NotificationRole } from './entities/notification.entity';
import { NotificationPreference } from './entities/notification-preference.entity';

@Injectable()
export class NotificationService {
    private transporter: nodemailer.Transporter;
    private readonly logger = new Logger(NotificationService.name);

    constructor(
        @InjectRepository(User)
        private userRepository: Repository<User>,
        @InjectRepository(Notification)
        private notificationRepository: Repository<Notification>,
        @InjectRepository(NotificationPreference)
        private notificationPreferenceRepository: Repository<NotificationPreference>,
        private configService: ConfigService,
    ) {
        this.initializeEmailTransporter();
    }

    private async initializeEmailTransporter() {
        try {
            // Récupérer les configurations
            const user = this.configService.get<string>('EMAIL_USER');
            const pass = this.configService.get<string>('EMAIL_PASSWORD');

            if (!user || !pass) {
                this.logger.error('Configuration email manquante dans les variables d\'environnement');
                return;
            }

            // Créer le transporteur
            this.transporter = nodemailer.createTransport({
                host: 'smtp.gmail.com',
                port: 587,
                secure: false,
                auth: {
                    user: user,
                    pass: pass
                },
                tls: {
                    rejectUnauthorized: false
                }
            });

            // Vérifier la configuration
            await this.transporter.verify();
            this.logger.log('Configuration email réussie ✅');
        } catch (error) {
            this.logger.error(`Erreur d'initialisation email: ${error.message}`, error.stack);
            throw new Error(`Erreur de configuration email: ${error.message}`);
        }
    }

    async sendReservationApprovedNotification(reservation: Reservation): Promise<void> {
        if (!this.transporter) {
            await this.initializeEmailTransporter();
        }

        const client = reservation.client;
        const vehicule = reservation.vehicule;

        const emailContent = `
            <h2>Confirmation de votre réservation</h2>
            <p>Bonjour ${client.nom},</p>
            <p>Votre réservation a été approuvée avec succès !</p>
            <h3>Détails de la réservation :</h3>
            <ul>
                <li>Véhicule : ${vehicule.marque?.nom} ${vehicule.modele?.nom}</li>
                <li>Date de début : ${new Date(reservation.dateDebut).toLocaleDateString()}</li>
                <li>Date de fin : ${new Date(reservation.dateFin).toLocaleDateString()}</li>
                <li>Montant total : ${reservation.prixTotal}€</li>
            </ul>
            <p>Si vous avez des questions, n'hésitez pas à nous contacter.</p>
            <p>Merci de votre confiance !</p>
        `;

        try {
            await this.sendEmail(client.email, {
                subject: 'Votre réservation a été approuvée !',
                html: emailContent
            });
            this.logger.log(`Email de confirmation envoyé à ${client.email} ✅`);
        } catch (error) {
            this.logger.error(`Erreur lors de l'envoi de l'email: ${error.message}`, error.stack);
            throw error;
        }
    }

    async sendEmail(to: string, options: { subject: string; html: string }): Promise<void> {
        if (!this.transporter) {
            await this.initializeEmailTransporter();
        }

        const mailOptions = {
            from: this.configService.get<string>('EMAIL_FROM', 'votre-email@gmail.com'),
            to,
            subject: options.subject,
            html: options.html
        };

        try {
            await this.transporter.sendMail(mailOptions);
        } catch (error) {
            this.logger.error(`Erreur détaillée lors de l'envoi de l'email: ${error.message}`, error.stack);
            throw error;
        }
    }

   

    async markAsRead(notificationId: string, userId: string): Promise<void> {
        try {
            await this.notificationRepository.update(
                { id: notificationId, userId },
                { read: true }
            );
        } catch (error) {
            this.logger.error(`Error marking notification as read: ${error.message}`);
            throw error;
        }
    }

    async markAllAsRead(userId: string): Promise<void> {
        try {
            await this.notificationRepository.update(
                { userId, read: false },
                { read: true }
            );
        } catch (error) {
            this.logger.error(`Error marking all notifications as read: ${error.message}`);
            throw error;
        }
    }

    async getNotificationPreferences(userId: string): Promise<NotificationPreference> {
        try {
            let preferences = await this.notificationPreferenceRepository.findOne({
                where: { userId }
            });

            if (!preferences) {
                // Create default preferences if none exist
                preferences = await this.notificationPreferenceRepository.save({
                    userId,
                    emailNotifications: true,
                    pushNotifications: true,
                    reservationUpdates: true,
                    promotionalEmails: false
                });
            }

            return preferences;
        } catch (error) {
            this.logger.error(`Error getting notification preferences: ${error.message}`);
            throw error;
        }
    }

    async updateNotificationPreferences(
        userId: string,
        preferences: Partial<NotificationPreference>
    ): Promise<NotificationPreference> {
        try {
            let userPreferences = await this.getNotificationPreferences(userId);
            
            // Update preferences
            Object.assign(userPreferences, preferences);
            
            return await this.notificationPreferenceRepository.save(userPreferences);
        } catch (error) {
            this.logger.error(`Error updating notification preferences: ${error.message}`);
            throw error;
        }
    }

    async getUnreadNotifications(userId: string, userRole: Role): Promise<Notification[]> {
        if (userRole === Role.SUPER_ADMIN) {
            // Super admin: all unread notifications
            return this.notificationRepository.find({ where: { read: false }, order: { createdAt: 'DESC' } });
        } else if (userRole === Role.ADMIN_AGENCE) {
            // Admin agence: only unread notifications for their agency
            const admin = await this.userRepository.findOne({ where: { id: userId } });
            if (!admin || !admin.agenceId) throw new Error('AgenceId required for admin agence');
            return this.notificationRepository.find({
                where: { agencyId: admin.agenceId, read: false },
                order: { createdAt: 'DESC' }
            });
        } else {
            // Client: only their own unread notifications
            return this.notificationRepository.find({
                where: { userId, read: false },
                order: { createdAt: 'DESC' }
            });
        }
    }

    // Super Admin Notifications
    async notifySuperAdmin(type: NotificationType, title: string, message: string, relatedId?: string): Promise<void> {
        const superAdmins = await this.userRepository.find({ where: { role: Role.SUPER_ADMIN } });
        
        for (const admin of superAdmins) {
            await this.createNotification(
                admin.id,
                type,
                NotificationRole.SUPER_ADMIN,
                title,
                message,
                relatedId
            );
        }
    }

    // Agency Admin Notifications
    async notifyAgencyAdmin(
        agencyId: string,
        type: NotificationType,
        title: string,
        message: string,
        relatedId?: string
    ): Promise<void> {
        const agencyAdmins = await this.userRepository.find({
            where: { role: Role.ADMIN_AGENCE, agenceId: agencyId }
        });

        for (const admin of agencyAdmins) {
            await this.createNotification(
                admin.id,
                type,
                NotificationRole.AGENCY_ADMIN,
                title,
                message,
                relatedId,
                agencyId
            );
        }
    }

    // Helper method to create notifications
    public async createNotification(
        userId: string,
        type: NotificationType,
        role: NotificationRole,
        title: string,
        message: string,
        relatedId?: string,
        agencyId?: string
    ): Promise<Notification> {
        try {
            const notification = this.notificationRepository.create({
                userId,
                type,
                role,
                title,
                message,
                relatedId,
                agencyId,
                read: false
            });
            
            return await this.notificationRepository.save(notification);
        } catch (error) {
            this.logger.error(`Error creating notification: ${error.message}`);
            throw error;
        }
    }

    // Get notifications based on user role
    async getUserNotifications(userId: string, userRole: Role): Promise<Notification[]> {
        if (userRole === Role.SUPER_ADMIN) {
            // Super admin: all notifications
            return this.notificationRepository.find({ order: { createdAt: 'DESC' } });
        } else if (userRole === Role.ADMIN_AGENCE) {
            // Admin agence: only notifications for their agency
            // Get the admin's agencyId
            const admin = await this.userRepository.findOne({ where: { id: userId } });
            if (!admin || !admin.agenceId) throw new Error('AgenceId required for admin agence');
            return this.notificationRepository.find({
                where: { agencyId: admin.agenceId },
                order: { createdAt: 'DESC' }
            });
        } else {
            // Client: only their own notifications
            return this.notificationRepository.find({
                where: { userId },
                order: { createdAt: 'DESC' }
            });
        }
    }

    async getUnreadCount(userId: string, userRole: Role): Promise<number> {
        if (userRole === Role.SUPER_ADMIN) {
            // Super admin: count all unread notifications
            return this.notificationRepository.count({ where: { read: false } });
        } else if (userRole === Role.ADMIN_AGENCE) {
            // Admin agence: count unread notifications for their agency
            const admin = await this.userRepository.findOne({ where: { id: userId } });
            if (!admin || !admin.agenceId) throw new Error('AgenceId required for admin agence');
            return this.notificationRepository.count({ where: { agencyId: admin.agenceId, read: false } });
        } else {
            // Client: count their own unread notifications
            return this.notificationRepository.count({ where: { userId, read: false } });
        }
    }

    async getNotificationsByUserRoleAgency(userId: string, role: Role, agencyId: string | undefined, requester: User) {
        if (role === Role.SUPER_ADMIN) {
            // Super admin: return all notifications
            return this.notificationRepository.find({ order: { createdAt: 'DESC' } });
        } else if (role === Role.ADMIN_AGENCE) {
            // Admin agence: only notifications related to their agency
            if (!agencyId) {
                throw new Error('agencyId is required for admin agence');
            }
            // Only allow if the requester is admin of the agency
            if (requester.role !== Role.SUPER_ADMIN && requester.agenceId !== agencyId) {
                throw new Error('Not authorized for this agency');
            }
            return this.notificationRepository.find({
                where: [
                    { agencyId },
                    { userId, role: NotificationRole.AGENCY_ADMIN },
                ],
                order: { createdAt: 'DESC' }
            });
        } else {
            // Other roles not allowed
            throw new Error('Not allowed');
        }
    }
} 