import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, ManyToMany } from 'typeorm';
import { Agence } from 'src/agence/entities/agence.entity';
import { Reservation } from 'src/reservation/entities/reservation.entity';
import { ApiProperty } from '@nestjs/swagger';

@Entity()
export class Option {
    @ApiProperty({ description: 'Unique identifier', example: 1 })
    @PrimaryGeneratedColumn()
    id: number;

    @ApiProperty({ description: 'Name of the option', example: 'Baby Seat' })
    @Column()
    nom: string;

    @ApiProperty({ description: 'Description of the option', example: 'Comfortable seat for babies', required: false, nullable: true })
    @Column({ nullable: true })
    description: string;

    @ApiProperty({ description: 'Price of the option per day', example: 10.5 })
    @Column({ type: 'decimal', precision: 10, scale: 2 })
    tarif: number;

    @ApiProperty({ description: 'Whether the option is active', example: true, default: true })
    @Column({ default: true })
    active: boolean;

    @ApiProperty({ description: 'Agency that offers this option', type: () => Agence })
    @ManyToOne(() => Agence, agence => agence.options)
    agence: Agence;

    @ApiProperty({ description: 'Reservations that include this option', type: () => [Reservation] })
    @ManyToMany(() => Reservation, reservation => reservation.options)
    reservations: Reservation[];
} 