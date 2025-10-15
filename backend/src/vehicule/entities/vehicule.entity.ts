import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, OneToMany, CreateDateColumn } from 'typeorm';
import { Agence } from '../../agence/entities/agence.entity';
import { Reservation } from '../../reservation/entities/reservation.entity';
import { Categorie } from 'src/categorie/entites/categorie.entity';
import { Promotion } from 'src/promotions/entites/promotions.entity';
import { Wishlist } from 'src/wishlist/entities/wishlist.entity';
import { Modele } from './modele.entity';
import { Marque } from './marque.entity';
import { ApiProperty } from '@nestjs/swagger';

@Entity()
export class Vehicule {
  @PrimaryGeneratedColumn()
  @ApiProperty({ description: 'ID unique du véhicule' })
  id: number;

  @ManyToOne(() => Modele, modele => modele.vehicules, { eager: true })
  @ApiProperty({
    description: 'Modèle du véhicule',
    type: () => Modele
  })
  modele: Modele;

  @ManyToOne(() => Marque, marque => marque.vehicules, { eager: true })
  @ApiProperty({
    description: 'Marque du véhicule',
    type: () => Marque
  })
  marque: Marque;

  @Column()
  @ApiProperty({ description: 'Couleur du véhicule', example: 'Rouge' })
  couleur: string;

  @Column({ unique: true })
  @ApiProperty({ description: 'Numéro d\'immatriculation', example: 'AB-123-CD' })
  matricule: string;

  @Column()
  @ApiProperty({ description: 'Tarif journalier de location', example: 100 })
  tarifJournalier: number;

  @Column({ default: true })
  @ApiProperty({ description: 'Indique si le véhicule est disponible', example: true })
  disponible: boolean;

  @Column({ nullable: true })
  @ApiProperty({ description: 'URL de l\'image du véhicule', required: false })
  imageUrl: string;

  @Column({ default: false })
  @ApiProperty({ description: 'Indique si le véhicule a une promotion active', example: false })
  hasPromotion: boolean;

  @Column({ nullable: true })
  @ApiProperty({ description: 'Prix original du véhicule', example: 100, required: false })
  prixOriginal: number;

  @Column({ nullable: true })
  @ApiProperty({ description: 'Prix avec promotion', example: 80, required: false })
  prixPromo: number;

  @Column({ nullable: true })
  @ApiProperty({ description: 'Pourcentage de réduction', example: 20, required: false })
  pourcentageReduction: number;

  @Column({ nullable: true })
  @ApiProperty({ description: 'ID de la promotion active', example: 1, required: false })
  promotionId: number;

  @Column({ nullable: true })
  @ApiProperty({ description: 'Année de fabrication', example: 2022, required: false })
  annee: number;

  @Column({ nullable: true })
  @ApiProperty({ description: 'Type de carburant', example: 'Diesel', required: false })
  carburant: string;

  @Column({ nullable: true })
  @ApiProperty({ description: 'Type de transmission', example: 'Automatique', required: false })
  transmission: string;

  @Column({ nullable: true })
  @ApiProperty({ description: 'Type de boîte de vitesses', example: 'Manuelle', required: false })
  boite: string;

  @Column({ nullable: true })
  @ApiProperty({ description: 'Kilométrage du véhicule', example: 15000, required: false })
  kilometrage: number;

  @ManyToOne(() => Categorie, categorie => categorie.vehicules, { eager: true })
  @ApiProperty({
    description: 'Catégorie du véhicule',
    type: () => Categorie
  })
  categorie: Categorie;

  @ManyToOne(() => Agence, agence => agence.vehicules, { eager: true })
  @ApiProperty({
    description: 'Agence à laquelle appartient le véhicule',
    type: () => Agence
  })
  agence: Agence;

  @OneToMany(() => Reservation, reservation => reservation.vehicule)
  @ApiProperty({
    description: 'Réservations associées au véhicule',
    type: () => [Reservation],
    required: false
  })
  reservations: Reservation[];

  @OneToMany(() => Promotion, promotion => promotion.vehicule)
  @ApiProperty({
    description: 'Promotions associées au véhicule',
    type: () => [Promotion],
    required: false
  })
  promotions: Promotion[];

  @OneToMany(() => Wishlist, wishlist => wishlist.vehicule)
  @ApiProperty({
    description: 'Utilisateurs qui ont ajouté ce véhicule à leur liste de souhaits',
    type: () => [Wishlist],
    required: false
  })
  wishlist: Wishlist[];

  @Column({ type: 'text', nullable: true })
  description: string;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;
}

