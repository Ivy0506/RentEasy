import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn, JoinColumn, AfterLoad } from 'typeorm';
import { Vehicule } from 'src/vehicule/entities/vehicule.entity';
import { User } from 'src/users/entities/user.entity';
import { ApiProperty } from '@nestjs/swagger';

@Entity()
export class Promotion {
  @PrimaryGeneratedColumn()
  @ApiProperty({ description: 'ID unique de la promotion' })
  id: number;

  @Column('float')
  @ApiProperty({
    description: 'Pourcentage de réduction pour la promotion (entre 0 et 100)',
    example: 15
  })
  pourcentage: number;

  @Column({ type: 'boolean', default: true })
  @ApiProperty({
    description: 'Indique si la promotion est disponible',
    example: true
  })
  disponibilite: boolean;

  @Column({ type: 'varchar', length: 50 })
  @ApiProperty({
    description: 'Statut de la promotion',
    example: 'actif'
  })
  status: string;

  @CreateDateColumn()
  @ApiProperty({ description: 'Date de création de la promotion' })
  createdAt: Date;

  @UpdateDateColumn()
  @ApiProperty({ description: 'Date de dernière modification de la promotion' })
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  startDate: Date;

  @Column({ type: 'timestamp', nullable: true })
  endDate: Date;

  // Relation avec le véhicule (Many promotions -> One vehicle)
  @ManyToOne(() => Vehicule, (vehicule) => vehicule.promotions, { onDelete: 'CASCADE' })
  @ApiProperty({
    description: 'Véhicule associé à la promotion',
    type: () => Vehicule
  })
  vehicule: Vehicule;

  // Relation avec l'Admin-Agence (Many promotions -> One Admin-Agence)
  @JoinColumn({ name: 'userId' })
  @ManyToOne(() => User, (adminAgence) => adminAgence.promotions, { onDelete: 'CASCADE' })
  @ApiProperty({
    description: 'Administrateur d\'agence qui a créé la promotion',
    type: () => User
  })
  adminAgence: User;

  // Propriétés virtuelles (non stockées en base de données)
  @ApiProperty({
    description: 'Prix réduit après application de la promotion',
    example: 85
  })
  prixReduit: number;

  @ApiProperty({
    description: 'Prix original du véhicule avant promotion',
    example: 100
  })
  prixOriginal: number;

  // Méthode appelée après le chargement de l'entité
  @AfterLoad()
  calculerPrixReduit() {
    if (this.vehicule && this.vehicule.tarifJournalier) {
      this.prixOriginal = this.vehicule.tarifJournalier;
      const reduction = (this.vehicule.tarifJournalier * this.pourcentage) / 100;
      this.prixReduit = Number((this.vehicule.tarifJournalier - reduction).toFixed(2));
    }
  }
}
