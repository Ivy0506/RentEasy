import { Parametres } from 'src/parametres/entities/parametres.entity';
import { User } from 'src/users/entities/user.entity';
import { Vehicule } from 'src/vehicule/entities/vehicule.entity';
import { Entity, Column, PrimaryGeneratedColumn, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { Role } from 'src/roles/roles.enum';
import { Option } from 'src/options/entities/option.entity';
import { Message } from 'src/messages/entities/message.entity';

@Entity()
export class Agence {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nom: string;

  @Column()
  email: string;

  @Column()
  matriculeFiscal: string;

  @Column({ nullable: true })
  telephone: string;

  @Column()
  adresse: string;

  @Column()
  ville: string;

  @Column()
  pays: string;

  @Column()
  codePostal: number;

  @Column('time')
  horairesOuverture: Date;

  @Column('time')
  horairesFermeture: Date;

  @Column({ nullable: true })
  image: string;

  @Column({ nullable: true })
  adminAgenceId: string;

  @ManyToOne(() => User, user => user.agences, {
    nullable: true
  })
  @JoinColumn({ name: 'adminAgenceId' })
  adminAgence: User;

  // Relation avec les véhicules (Une agence a plusieurs véhicules)
  @OneToMany(() => Vehicule, (vehicule) => vehicule.agence)
  vehicules: Vehicule[];

  // Relation avec Parametres (Une agence peut avoir plusieurs paramètres)
  @OneToMany(() => Parametres, (parametre) => parametre.agence)
  parametres: Parametres[];

  // Relation avec Options (Une agence peut avoir plusieurs options)
  @OneToMany(() => Option, (option) => option.agence)
  options: Option[];

  // Relation avec Messages (Une agence peut avoir plusieurs messages)
  @OneToMany(() => Message, (message) => message.agence)
  messages: Message[];
}
