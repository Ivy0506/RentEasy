import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Vehicule } from 'src/vehicule/entities/vehicule.entity';
import { ApiProperty } from '@nestjs/swagger';

@Entity()
export class Categorie {
  @PrimaryGeneratedColumn()
  @ApiProperty({ example: 1 })
  id: number;

  @Column()
  @ApiProperty({ example: 'SUV' })
  nom: string;

  @Column({ nullable: true })
  @ApiProperty({ example: 'Véhicules spacieux adaptés aux familles', required: false })
  description?: string;

  @OneToMany(() => Vehicule, vehicule => vehicule.categorie)
  vehicules: Vehicule[];
}