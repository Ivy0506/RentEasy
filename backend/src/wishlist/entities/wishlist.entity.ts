import { Entity, PrimaryGeneratedColumn, ManyToOne, CreateDateColumn } from 'typeorm';
import { User } from 'src/users/entities/user.entity';
import { Vehicule } from 'src/vehicule/entities/vehicule.entity';
import { ApiProperty } from '@nestjs/swagger';

@Entity()
export class Wishlist {
    @PrimaryGeneratedColumn()
    @ApiProperty({ description: 'ID unique de l\'élément de la liste de souhaits' })
    id: number;

    @ManyToOne(() => User, user => user.wishlist, { eager: true, onDelete: 'CASCADE' })
    @ApiProperty({
        description: 'Client qui a ajouté le véhicule à sa liste de souhaits',
        type: () => User
    })
    client: User;

    @ManyToOne(() => Vehicule, vehicule => vehicule.wishlist, { eager: true, onDelete: 'CASCADE' })
    @ApiProperty({
        description: 'Véhicule ajouté à la liste de souhaits',
        type: () => Vehicule
    })
    vehicule: Vehicule;

    @CreateDateColumn()
    @ApiProperty({ description: 'Date d\'ajout à la liste de souhaits' })
    dateAjout: Date;
} 