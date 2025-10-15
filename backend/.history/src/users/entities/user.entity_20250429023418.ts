import { genSalt, hash } from 'bcryptjs';
import { Agence } from 'src/agence/entities/agence.entity';
import { Promotion } from 'src/promotions/entites/promotions.entity';
import { Reservation } from 'src/reservation/entities/reservation.entity';
import { Role } from 'src/roles/roles.enum';
import { Entity, Column, PrimaryGeneratedColumn, OneToMany, BeforeUpdate, BeforeInsert, ManyToOne, JoinColumn } from 'typeorm';

@Entity()
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false })
  nom: string;

  @Column({ nullable: false })
  prenom: string;  // Nouveau champ

  @Column({ unique: true, nullable: false })
  email: string;

  @Column()
  motDePasse: string;

  @BeforeInsert()
  async hashPassword() {
    const salt = await genSalt();
    this.motDePasse = await hash(this.motDePasse.toString(), salt);
  }

  @BeforeUpdate()
  async hashUpdatedPassword() {
    if (this.motDePasse) {
      const salt = await genSalt();
      this.motDePasse = await hash(this.motDePasse.toString(), salt);
    }
  }

  @Column({ type: 'enum', enum: Role, default: Role.CLIENT })
  role: Role;

  @Column({ nullable: true })
  telephone: string;  // Nouveau champ

  @Column({ nullable: true })
  adresse: string;  //  Nouveau champ

  @Column({ default: true })
  actif: boolean;  // Indique si l'utilisateur est actif

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  dateInscription: Date;  //  Ajout de la date d'inscription

  @Column({ nullable: true })
  agenceId: string;

  @ManyToOne(() => Agence, { nullable: true })
  @JoinColumn({ name: 'agenceId' })
  agence: Agence;

  @OneToMany(() => Agence, (agence) => agence.superAdmin)
  agences: Agence[];

  @OneToMany(() => Reservation, (reservation) => reservation.client)
  reservations: Reservation[];

  @OneToMany(() => Promotion, (promotion) => promotion.adminAgence)
  promotions: Promotion[];
}
//test

