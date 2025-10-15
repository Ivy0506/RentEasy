import { Reglement } from 'src/reglement/entities/reglement.entity';
import { User } from 'src/users/entities/user.entity';
import { Vehicule } from 'src/vehicule/entities/vehicule.entity';
import { Option } from 'src/options/entities/option.entity';
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, ManyToMany, JoinTable, JoinColumn } from 'typeorm';

//import { ReservationStatut } from '../reservation.enum';

export enum ReservationStatus {
  EN_ATTENTE = 'en_attente',
  PENDING_PAYMENT = 'pending_payment',
  APPROUVEE = 'approuvee',
  ANNULEE = 'annulee',
  TERMINEE = 'terminee',
}

@Entity()
export class Reservation {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'date' })
  dateDebut: Date;

  @Column({ type: 'date' })
  dateFin: Date;


  @Column({ type: 'enum', enum: ReservationStatus, default: ReservationStatus.EN_ATTENTE, }) // Valeur par défaut
  statut: ReservationStatus;

  @Column({ type: 'float', default: 0 })
  prixTotal: number;

  @Column({ type: 'boolean', default: false })
  reductionAppliquee: boolean;

  @Column({ type: 'float', default: 0 })
  pourcentageReduction: number;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' })
  updatedAt: Date;

  @JoinColumn({ name: 'userId' })
  @ManyToOne(() => User, (User) => User.reservations, { eager: true, onDelete: "CASCADE" })
  client: User;

  @ManyToOne(() => Vehicule, (vehicule) => vehicule.reservations, { eager: true, onDelete: "CASCADE" })
  vehicule: Vehicule;


  @OneToMany(() => Reglement, (reglement) => reglement.reservation)
  reglements: Reglement[];

  // Relation avec Options (1-* avec une table intermédiaire)
  @ManyToMany(() => Option, option => option.reservations, { eager: true })
  @JoinTable({
    name: 'reservation_options',
    joinColumn: {
      name: 'reservation_id',
      referencedColumnName: 'id'
    },
    inverseJoinColumn: {
      name: 'option_id',
      referencedColumnName: 'id'
    }
  })
  options: Option[];
}
