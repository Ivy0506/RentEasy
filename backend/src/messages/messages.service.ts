import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from './entities/message.entity';
import { User } from 'src/users/entities/user.entity';
import { Agence } from 'src/agence/entities/agence.entity';
import { CreateMessageDto } from './dto/create-message.dto';
import { Role } from 'src/roles/roles.enum';
import * as nodemailer from 'nodemailer';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Message)
    private messageRepository: Repository<Message>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Agence)
    private agenceRepository: Repository<Agence>,
    private configService: ConfigService,
  ) {}

  private async sendEmail(to: string, subject: string, html: string) {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: this.configService.get<string>('RESET_EMAIL_USER'),
        pass: this.configService.get<string>('RESET_EMAIL_PASS')
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    try {
      await transporter.verify();
      await transporter.sendMail({
        from: `"Support" <${this.configService.get<string>('RESET_EMAIL_USER')}>`,
        to,
        subject,
        html
      });
      console.log(`Email sent to ${to} with subject: ${subject}`);
    } catch (error) {
      console.error('Erreur lors de l\'envoi de l\'email de notification:', error);
    }
  }

  async envoyerMessage(expediteurId: string, createMessageDto: CreateMessageDto) {
    const expediteur = await this.userRepository.findOne({ where: { id: expediteurId }, relations: ['agences'] });
    if (!expediteur) {
      throw new NotFoundException('Sender not found');
    }

    let destinataire: User | null = null;
    let agenceCible: Agence | null = null;
    let parentMessage: Message | null = null;

    if (createMessageDto.parentMessageId) {
      parentMessage = await this.messageRepository.findOne({ where: { id: createMessageDto.parentMessageId }, relations: ['expediteur', 'destinataire', 'agence'] });
      if (!parentMessage) {
        throw new NotFoundException('Parent message not found.');
      }
      // For a reply, the recipient is the sender of the parent message
      destinataire = parentMessage.expediteur;

      // Additional checks for replies based on roles
      if (expediteur.id === parentMessage.destinataire.id) {
        // User replying to a message they received
        // The destination is already set to the original sender (parentMessage.expediteur)

        // If the parent message was associated with an agency and the current sender is an agency admin
        // or super admin, ensure the reply maintains the agency context if relevant.
        if (parentMessage.agence && (expediteur.role === Role.ADMIN_AGENCE || expediteur.role === Role.SUPER_ADMIN)) {
            agenceCible = parentMessage.agence;
        }
      } else {
        throw new BadRequestException('You can only reply to messages you have received.');
      }

    } else {
      // Original message logic
      if (expediteur.role === Role.ADMIN_AGENCE) {
        destinataire = await this.userRepository.findOne({ where: { role: Role.SUPER_ADMIN } });
        if (!destinataire) {
          throw new NotFoundException('Super Admin recipient not found. Cannot send message from Agency Admin.');
        }
        if (createMessageDto.destinataireId || createMessageDto.agenceId) {
          throw new BadRequestException('Agency Admins can only send messages to Super Admins.');
        }
      }
      else if (expediteur.role === Role.CLIENT) {
        if (!createMessageDto.agenceId) {
          throw new BadRequestException('Agency ID is required for client messages.');
        }
        agenceCible = await this.agenceRepository.findOne({ where: { id: createMessageDto.agenceId }, relations: ['adminAgence'] });
        if (!agenceCible) {
          throw new NotFoundException(`Agency with ID ${createMessageDto.agenceId} not found.`);
        }
        if (!agenceCible.adminAgence) {
          throw new NotFoundException(`Admin for agency ${agenceCible.nom} not found.`);
        }
        destinataire = agenceCible.adminAgence;
        if (createMessageDto.destinataireId) {
          throw new BadRequestException('Clients can only send messages to their selected agency\'s admin.');
        }
      }
      else {
        if (!createMessageDto.destinataireId) {
          throw new BadRequestException('Recipient ID is required for this message type.');
        }
        destinataire = await this.userRepository.findOneBy({ id: createMessageDto.destinataireId });
        if (!destinataire) {
          throw new NotFoundException('Recipient not found');
        }
        if (createMessageDto.agenceId) {
          agenceCible = await this.agenceRepository.findOneBy({ id: createMessageDto.agenceId });
          if (!agenceCible) {
            throw new NotFoundException('Agency not found');
          }
        }
      }
    }

    if (!destinataire) {
        throw new BadRequestException('Message recipient could not be determined.');
    }

    const message = this.messageRepository.create({
      contenu: createMessageDto.contenu,
      sujet: createMessageDto.sujet,
      expediteur,
      destinataire,
      agence: agenceCible, 
      parentMessage: parentMessage, // Link to parent message
    });

    const savedMessage = await this.messageRepository.save(message);

    const emailSubject = createMessageDto.sujet || 'Nouveau message reçu';
    const emailHtml = `
      <p>Bonjour ${destinataire.prenom},</p>
      <p>Vous avez reçu un nouveau message de ${expediteur.nom} ${expediteur.prenom}.</p>
      <p>Sujet: ${createMessageDto.sujet || 'Pas de sujet'}</p>
      <p>Contenu:</p>
      <p>${createMessageDto.contenu}</p>
      <p>Veuillez vous connecter à votre compte pour répondre.</p>
    `;
    await this.sendEmail(destinataire.email, emailSubject, emailHtml);

    return savedMessage;
  }

  async findSentMessages(userId: string) {
    return this.messageRepository.find({
      where: { expediteur: { id: userId } },
      relations: ['destinataire', 'agence', 'parentMessage'],
      order: { dateEnvoi: 'DESC' },
    });
  }

  async findReceivedMessages(userId: string) {
    return this.messageRepository.find({
      where: { destinataire: { id: userId } },
      relations: ['expediteur', 'agence', 'parentMessage'],
      order: { dateEnvoi: 'DESC' },
    });
  }

  async getConversation(userId: string, messageId: string) {
    const currentUser = await this.userRepository.findOne({ where: { id: userId }, relations: ['agences'] });
    if (!currentUser) {
      throw new NotFoundException('Current user not found.');
    }

    const initialMessage = await this.messageRepository.findOne({
      where: { id: messageId },
      relations: ['expediteur', 'destinataire', 'agence'],
    });

    if (!initialMessage) {
      throw new NotFoundException('Message not found.');
    }

    // Access check: Ensure the current user is part of this message or has agency-level access
    const isSenderOrReceiver = initialMessage.expediteur.id === userId || initialMessage.destinataire.id === userId;
    const hasAgencyAccess = initialMessage.agence && currentUser.role === Role.ADMIN_AGENCE && currentUser.agences?.[0]?.id === initialMessage.agence.id;

    if (!isSenderOrReceiver && !hasAgencyAccess) {
      throw new ForbiddenException('You do not have access to this conversation.');
    }

    // Determine the two participants whose conversation is being requested
    const participant1Id = initialMessage.expediteur.id;
    const participant2Id = initialMessage.destinataire.id;
    const conversationAgenceId = initialMessage.agence ? initialMessage.agence.id : null;

    const whereConditions: any[] = [
      {
        expediteur: { id: participant1Id },
        destinataire: { id: participant2Id },
      },
      {
        expediteur: { id: participant2Id },
        destinataire: { id: participant1Id },
      },
    ];

    const conversation = await this.messageRepository.find({
      where: whereConditions,
      relations: ['expediteur', 'destinataire', 'agence', 'parentMessage'],
      order: { dateEnvoi: 'ASC' },
    });

    // Filter the conversation in memory if an agency is involved.
    // This helps diagnose if the TypeORM where clause with nested relations is the issue.
    if (conversationAgenceId) {
      return conversation.filter(msg => msg.agence?.id === conversationAgenceId);
    }

    return conversation;
  }

  async findMessagesForAgencyAdmin(adminId: string) {
    const admin = await this.userRepository.findOne({ where: { id: adminId }, relations: ['agences'] });
    if (!admin || admin.role !== Role.ADMIN_AGENCE || !admin.agences || admin.agences.length === 0) {
      throw new NotFoundException('Agency Admin not found or not assigned to an agency.');
    }

    const agencyId = admin.agences[0].id; // Assuming an admin is assigned to one agency

    return this.messageRepository.find({
      where: [
        { agence: { id: agencyId }, destinataire: { id: adminId } }, // Messages sent to this agency's admin
        { agence: { id: agencyId }, expediteur: { id: adminId } },   // Messages sent by this agency's admin
        { agence: { id: agencyId }, destinataire: { role: Role.SUPER_ADMIN }, expediteur: { role: Role.ADMIN_AGENCE } } // Messages from this agency admin to super admin
      ],
      relations: ['expediteur', 'destinataire', 'agence', 'parentMessage'],
      order: { dateEnvoi: 'DESC' },
    });
  }

  async findMessagesForSuperAdmin(superAdminId: string) {
    const superAdmin = await this.userRepository.findOneBy({ id: superAdminId });
    if (!superAdmin || superAdmin.role !== Role.SUPER_ADMIN) {
      throw new NotFoundException('Super Admin not found.');
    }

    return this.messageRepository.find({
      where: [
        { destinataire: { id: superAdminId } }, // Messages received by Super Admin (e.g., from agency admins)
        { expediteur: { id: superAdminId } },   // Messages sent by Super Admin (e.g., replies to agency admins)
      ],
      relations: ['expediteur', 'destinataire', 'agence', 'parentMessage'],
      order: { dateEnvoi: 'DESC' },
    });
  }

  async deleteMessage(messageId: string, currentUser: User): Promise<void> {
    const message = await this.messageRepository.findOne({
      where: { id: messageId },
      relations: ['expediteur', 'destinataire', 'agence', 'parentMessage'],
    });

    if (!message) {
      throw new NotFoundException('Message not found.');
    }

    // Authorization logic
    if (currentUser.role === Role.SUPER_ADMIN) {
      // Super Admin can delete any message
      await this.messageRepository.remove(message);
      return;
    }

    if (currentUser.role === Role.ADMIN_AGENCE) {
      // Agency Admin can delete messages they sent or messages received that are related to their agency
      const userAgencies = currentUser.agences.map(agency => agency.id);

      const canDelete = (
        (message.expediteur.id === currentUser.id) || // Sent by the admin
        (message.destinataire.id === currentUser.id && message.agence && userAgencies.includes(message.agence.id)) // Received by admin and related to their agency
      );

      if (!canDelete) {
        throw new ForbiddenException('You are not authorized to delete this message.');
      }
      await this.messageRepository.remove(message);
      return;
    }

    if (currentUser.role === Role.CLIENT) {
      // Client can only delete messages they sent
      if (message.expediteur.id !== currentUser.id) {
        throw new ForbiddenException('You can only delete messages you have sent.');
      }
      await this.messageRepository.remove(message);
      return;
    }

    throw new ForbiddenException('You are not authorized to delete this message.');
  }

  async getUnreadCount(userId: string): Promise<number> {
    const user = await this.userRepository.findOne({ 
      where: { id: userId }, 
      relations: ['agences'] 
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    if (user.role === Role.SUPER_ADMIN) {
      // Super Admin: count all unread messages received
      return this.messageRepository.count({
        where: { 
          destinataire: { id: userId },
          read: false 
        }
      });
    } else if (user.role === Role.ADMIN_AGENCE) {
      // Agency Admin: count unread messages for their agency or directly to them
      const userAgencies = user.agences.map(agency => agency.id);
      
      return this.messageRepository.count({
        where: [
          { 
            destinataire: { id: userId },
            read: false 
          },
          { 
            agence: { id: userAgencies[0] }, // Assuming one agency per admin
            destinataire: { id: userId },
            read: false 
          }
        ]
      });
    } else {
      // Client: count their own unread messages
      return this.messageRepository.count({
        where: { 
          destinataire: { id: userId },
          read: false 
        }
      });
    }
  }

  async markAsRead(messageId: string, userId: string): Promise<void> {
    const message = await this.messageRepository.findOne({
      where: { id: messageId },
      relations: ['destinataire', 'expediteur', 'agence']
    });

    if (!message) {
      throw new NotFoundException('Message not found.');
    }

    // Check if the user is the recipient of the message
    if (message.destinataire.id !== userId) {
      throw new ForbiddenException('You can only mark messages you received as read.');
    }

    message.read = true;
    await this.messageRepository.save(message);
  }
} 