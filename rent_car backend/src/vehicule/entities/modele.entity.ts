import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, OneToMany } from 'typeorm';
import { Marque } from './marque.entity';
import { Vehicule } from './vehicule.entity';

@Entity()
export class Modele {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    nom: string;

    @Column({ nullable: true })
    imageUrl: string;

    @Column({ nullable: true })
    description: string;

    @Column({ default: true })
    active: boolean;

    @ManyToOne(() => Marque, marque => marque.modeles, { eager: true })
    marque: Marque;

    @OneToMany(() => Vehicule, vehicule => vehicule.modele)
    vehicules: Vehicule[];
} 