import { Entity, Column, PrimaryGeneratedColumn, OneToMany } from 'typeorm';
import { Modele } from './modele.entity';
import { Vehicule } from './vehicule.entity';

@Entity()
export class Marque {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ unique: true })
    nom: string;

    @Column({ nullable: true })
    logoUrl: string;

    @Column({ nullable: true })
    description: string;

    @Column({ default: true })
    active: boolean;

    @OneToMany(() => Modele, modele => modele.marque)
    modeles: Modele[];

    @OneToMany(() => Vehicule, vehicule => vehicule.marque)
    vehicules: Vehicule[];
} 