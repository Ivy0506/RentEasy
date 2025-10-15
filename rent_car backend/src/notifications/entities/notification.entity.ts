import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

export enum NotificationType {
    // Super Admin Notifications
    NEW_USER_REGISTRATION = 'NEW_USER_REGISTRATION',
    NEW_VEHICLE_ADDED = 'NEW_VEHICLE_ADDED',
    RESERVATION_CREATED = 'RESERVATION_CREATED',
    RESERVATION_MODIFIED = 'RESERVATION_MODIFIED',
    RESERVATION_CANCELLED = 'RESERVATION_CANCELLED',
    CLIENT_ISSUE_REPORTED = 'CLIENT_ISSUE_REPORTED',
    VEHICLE_RETURN_DELAYED = 'VEHICLE_RETURN_DELAYED',
    ROLE_PERMISSION_CHANGED = 'ROLE_PERMISSION_CHANGED',
    PAYMENT_RECEIVED = 'PAYMENT_RECEIVED',
    PAYMENT_FAILED = 'PAYMENT_FAILED',
    PAYMENT_REFUNDED = 'PAYMENT_REFUNDED',
    NEW_AGENCY_ADDED = 'NEW_AGENCY_ADDED',
    NEW_ADMIN_ADDED = 'NEW_ADMIN_ADDED',
    VEHICLE_STATUS_CHANGED = 'VEHICLE_STATUS_CHANGED',

    // Agency Admin Notifications
    NEW_CLIENT_REGISTRATION = 'NEW_CLIENT_REGISTRATION',
    NEW_AGENCY_RESERVATION = 'NEW_AGENCY_RESERVATION',
    AGENCY_RESERVATION_MODIFIED = 'AGENCY_RESERVATION_MODIFIED',
    AGENCY_RESERVATION_CANCELLED = 'AGENCY_RESERVATION_CANCELLED',
    VEHICLE_RETURN_TODAY = 'VEHICLE_RETURN_TODAY',
    AGENCY_VEHICLE_ISSUE = 'AGENCY_VEHICLE_ISSUE',
    VEHICLE_MAINTENANCE_STARTED = 'VEHICLE_MAINTENANCE_STARTED',
    VEHICLE_MAINTENANCE_COMPLETED = 'VEHICLE_MAINTENANCE_COMPLETED',
    NEW_AGENCY_VEHICLE = 'NEW_AGENCY_VEHICLE',
    AGENCY_PAYMENT_RECEIVED = 'AGENCY_PAYMENT_RECEIVED',
    CLIENT_SUPPORT_REQUEST = 'CLIENT_SUPPORT_REQUEST'
}

export enum NotificationRole {
    SUPER_ADMIN = 'SUPER_ADMIN',
    AGENCY_ADMIN = 'AGENCY_ADMIN',
    CLIENT = 'CLIENT'
}

@Entity()
export class Notification {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    userId: string;

    @Column({
        type: 'enum',
        enum: NotificationType,
        default: NotificationType.NEW_USER_REGISTRATION
    })
    type: NotificationType;

    @Column({
        type: 'enum',
        enum: NotificationRole,
        default: NotificationRole.CLIENT
    })
    role: NotificationRole;

    @Column()
    title: string;

    @Column()
    message: string;

    @Column({ default: false })
    read: boolean;

    @CreateDateColumn()
    createdAt: Date;

    @Column({ nullable: true })
    relatedId: string; // id du véhicule, réservation, user, etc. (optionnel)

    @Column({ nullable: true })
    agencyId: string; // For agency-specific notifications
} 