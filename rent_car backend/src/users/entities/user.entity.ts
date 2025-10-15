import { genSalt, hash } from 'bcryptjs';
import { Agence } from 'src/agence/entities/agence.entity';
import { Promotion } from 'src/promotions/entites/promotions.entity';
import { Reservation } from 'src/reservation/entities/reservation.entity';
import { Role } from 'src/roles/roles.enum';
import { Wishlist } from 'src/wishlist/entities/wishlist.entity';
import { Entity, Column, PrimaryGeneratedColumn, OneToMany, BeforeUpdate, BeforeInsert, ManyToOne, JoinColumn, AfterLoad } from 'typeorm';
import { ApiProperty, ApiHideProperty } from '@nestjs/swagger';
import { Message } from 'src/messages/entities/message.entity';

@Entity()
export class User {
  @PrimaryGeneratedColumn('uuid')
  @ApiProperty({ description: 'ID unique de l\'utilisateur' })
  id: string;

  @Column({ nullable: false })
  @ApiProperty({ description: 'Nom de l\'utilisateur' })
  nom: string;

  @Column({ nullable: false })
  @ApiProperty({ description: 'Prénom de l\'utilisateur' })
  prenom: string;

  @Column({ unique: true, nullable: false })
  @ApiProperty({ description: 'Email de l\'utilisateur' })
  email: string;

  @Column()
  @ApiHideProperty() // Cache le mot de passe dans la documentation Swagger
  motDePasse: string;

  @BeforeInsert()
  async hashPassword() {
    if (this.motDePasse && !this.motDePasse.startsWith('$2')) {
      const salt = await genSalt();
      this.motDePasse = await hash(this.motDePasse.toString(), salt);
    }
  }

  @BeforeUpdate()
  async hashUpdatedPassword() {
    if (this.motDePasse && !this.motDePasse.startsWith('$2')) {
      const salt = await genSalt();
      this.motDePasse = await hash(this.motDePasse.toString(), salt);
    }
  }

  @Column({ type: 'enum', enum: Role, default: Role.CLIENT })
  @ApiProperty({ description: 'Rôle de l\'utilisateur', enum: Role })
  role: Role;

  @Column({ nullable: true })
  @ApiProperty({ description: 'Numéro de téléphone', required: false })
  telephone: string;

  @Column({ nullable: true })
  @ApiProperty({ description: 'Adresse', required: false })
  adresse: string;

  @Column({ default: true })
  @ApiProperty({ description: 'Indique si l\'utilisateur est actif' })
  actif: boolean;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  @ApiProperty({ description: 'Date d\'inscription' })
  dateInscription: Date;

  @Column({ nullable: true })
  @ApiProperty({ description: 'ID de l\'agence associée', required: false })
  agenceId: string;

  // Champs spécifiques aux clients (permis de conduire)
  @Column({ nullable: true })
  @ApiProperty({ description: 'Numéro de permis de conduire (pour clients)', required: false })
  numeroPermis: string;

  @Column({ nullable: true, type: 'date' })
  @ApiProperty({ description: 'Date de délivrance du permis (pour clients)', required: false })
  dateDelivrancePermis: Date;

  @Column({ nullable: true, type: 'date' })
  @ApiProperty({ description: 'Date d\'expiration du permis (pour clients)', required: false })
  dateExpirationPermis: Date;

  // Champ optionnel pour l'image de profil
  @Column({ nullable: true })
  @ApiProperty({ description: 'URL de l\'image de profil', required: false })
  image: string;

  @OneToMany(() => Agence, (agence) => agence.adminAgence)
  @ApiProperty({
    description: 'Agences administrées par l\'utilisateur',
    type: () => [Agence],
    required: false
  })
  agences: Agence[];

  @OneToMany(() => Reservation, (reservation) => reservation.client)
  @ApiProperty({
    description: 'Réservations effectuées par l\'utilisateur',
    type: () => [Reservation],
    required: false
  })
  reservations: Reservation[];

  @OneToMany(() => Promotion, (promotion) => promotion.adminAgence)
  @ApiProperty({
    description: 'Promotions créées par l\'administrateur d\'agence',
    type: () => [Promotion],
    required: false
  })
  promotions: Promotion[];

  @OneToMany(() => Wishlist, (wishlist) => wishlist.client)
  @ApiProperty({
    description: 'Liste de souhaits du client',
    type: () => [Wishlist],
    required: false
  })
  wishlist: Wishlist[];

  @Column({ type: 'varchar', nullable: true })
  resetToken: string | null;

  @Column({ type: 'timestamp', nullable: true })
  resetTokenExpires: Date | null;

  @Column({ default: false })
  isEmailConfirmed: boolean;

  @Column({ type: 'varchar', nullable: true })
  emailConfirmationToken: string | null;

  @OneToMany(() => Message, message => message.expediteur)
  messagesEnvoyes: Message[];

  @OneToMany(() => Message, message => message.destinataire)
  messagesRecus: Message[];
}
//test

