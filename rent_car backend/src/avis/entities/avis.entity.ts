import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { User } from 'src/users/entities/user.entity';
import { Vehicule } from 'src/vehicule/entities/vehicule.entity';

@Entity()
export class Avis {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, (user) => user.id, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'clientId' })
  client: User;

  @ManyToOne(() => Vehicule, (vehicule) => vehicule.id, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'vehiculeId' })
  vehicule: Vehicule;

  @Column()
  note: number;

  @Column({ length: 500 })
  commentaire: string;

  @CreateDateColumn()
  createdAt: Date;
}

export default Avis;
