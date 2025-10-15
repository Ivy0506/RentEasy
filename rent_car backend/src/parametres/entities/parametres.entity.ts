import { Entity, Column, PrimaryGeneratedColumn, ManyToOne } from 'typeorm';
import { Agence } from '../../agence/entities/agence.entity';

@Entity()
export class Parametres {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  delaiDisponibilite: number;

  @Column()
  modeAppResv: string;

  @Column()
  dureeMaxLoc: number;

  @Column()
  annulationPossible: boolean;

  @Column()
  delaiAnnulation: number;

  // Relation avec Agence (Un paramètre appartient à une agence)
  @ManyToOne(() => Agence, (agence) => agence.parametres, { onDelete: 'CASCADE' })
  agence: Agence;
}
