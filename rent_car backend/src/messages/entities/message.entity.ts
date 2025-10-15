import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, OneToMany, JoinColumn } from 'typeorm';
import { User } from 'src/users/entities/user.entity';
import { Agence } from 'src/agence/entities/agence.entity';
import { ApiProperty } from '@nestjs/swagger';

@Entity()
export class Message {
  @ApiProperty({ description: 'ID unique du message', example: 'a1b2c3d4-e5f6-7890-1234-567890abcdef' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'Contenu du message', example: 'Bonjour, je souhaite plus d\'informations sur la location.' })
  @Column()
  contenu: string;

  @ApiProperty({ description: 'Sujet du message (optionnel)', example: 'Demande de renseignement', nullable: true })
  @Column({ nullable: true })
  sujet: string;

  @ApiProperty({ description: 'Expéditeur du message', type: () => User })
  @ManyToOne(() => User, user => user.messagesEnvoyes, { nullable: true })
  expediteur: User;

  @ApiProperty({ description: 'Destinataire du message', type: () => User })
  @ManyToOne(() => User, user => user.messagesRecus, { nullable: true })
  destinataire: User;

  @ApiProperty({ description: 'Agence concernée par le message (pour les messages clients)', type: () => Agence, nullable: true })
  @ManyToOne(() => Agence, agence => agence.messages, { nullable: true })
  agence: Agence;

  @ApiProperty({ description: 'Date et heure d\'envoi du message', example: '2024-06-08T10:00:00Z' })
  @CreateDateColumn()
  dateEnvoi: Date;

  @ApiProperty({ description: 'Indique si le message a été lu par le destinataire', example: false })
  @Column({ default: false })
  read: boolean;

  // Self-referencing relations for replies
  @ManyToOne(() => Message, message => message.children, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'parentMessageId' })
  parentMessage: Message;

  @Column({ nullable: true })
  parentMessageId: string;

  @OneToMany(() => Message, message => message.parentMessage)
  children: Message[];
} 