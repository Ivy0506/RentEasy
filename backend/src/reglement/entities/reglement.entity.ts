import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Reservation } from '../../reservation/entities/reservation.entity';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum MethodePaiement {
  CARTE = 'carte'
}

export enum StatusPaiement {
  EN_ATTENTE = 'en attente',
  EFFECTUE = 'effectué',
  ANNULE = 'annulé'
}

@Entity()
export class Reglement {
  @PrimaryGeneratedColumn()
  @ApiProperty({ description: 'ID unique du règlement' })
  id: number;

  @Column({ type: 'float' })
  @ApiProperty({ description: 'Montant du paiement', example: 150.00 })
  montant: number;

  @Column({
    type: 'enum',
    enum: MethodePaiement,
    default: MethodePaiement.CARTE
  })
  @ApiProperty({
    description: 'Méthode de paiement',
    enum: MethodePaiement,
    example: MethodePaiement.CARTE
  })
  methode: MethodePaiement;

  @Column({
    type: 'enum',
    enum: StatusPaiement,
    default: StatusPaiement.EN_ATTENTE
  })
  @ApiProperty({
    description: 'Statut du paiement',
    enum: StatusPaiement,
    example: StatusPaiement.EN_ATTENTE
  })
  status: StatusPaiement;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  @ApiProperty({ description: 'Date du paiement' })
  date: Date;

  // Champs pour le paiement par carte (optionnels)
  @Column({ nullable: true, length: 16 })
  @ApiPropertyOptional({ description: 'Numéro de carte (masqué pour la sécurité)', example: '****1234' })
  numeroCarte?: string;

  @Column({ nullable: true })
  @ApiPropertyOptional({ description: 'Titulaire de la carte', example: 'Jean Dupont' })
  titulaireCarte?: string;

  @Column({ nullable: true, length: 5 })
  @ApiPropertyOptional({ description: 'Date d\'expiration de la carte (MM/YY)', example: '12/25' })
  dateExpiration?: string;

  // Relation avec Reservation (1-n)
  @ManyToOne(() => Reservation, (reservation) => reservation.reglements)
  @ApiProperty({
    description: 'Réservation associée au paiement',
    type: () => Reservation
  })
  reservation: Reservation;
}
