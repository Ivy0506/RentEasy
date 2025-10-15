import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, ActivatedRoute, Params } from '@angular/router';
import { MessageService } from '../../services/message.service';
import { Message, CreateMessageDto } from '../../models/message.model';
import { AuthService } from '../../services/auth.service';
import { Agence } from '../../models/agence.model';
import { FormsModule } from '@angular/forms';
import { AgenceService } from '../../services/agence.service'; // Assuming you have an AgenceService

@Component({
  selector: 'app-message-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './message-list.component.html',
  styleUrls: ['./message-list.component.css']
})
export class MessageListComponent implements OnInit {
  sentMessages: Message[] = [];
  receivedMessages: Message[] = [];
  activeTab: 'received' | 'sent' = 'received';
  showNewMessageModal = false;
  newMessageContent: string = '';
  newMessageSubject: string = '';
  selectedRecipientAgenceId: string = '';
  selectedAgence: Agence | null = null;
  agences: Agence[] = [];
  loading = false;
  error: string | null = null;
  successMessage: string | null = null;

  constructor(
    private messageService: MessageService,
    private router: Router,
    private authService: AuthService,
    private agenceService: AgenceService,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this.loadMessages();
    if (this.authService.currentUser) {
      this.loadAgences();
    }
    
    this.route.queryParams.subscribe((params: Params) => {
      const recipientAgenceId = params['recipientAgenceId'];
      if (recipientAgenceId) {
        this.selectedRecipientAgenceId = recipientAgenceId;
        this.loadSelectedAgence(recipientAgenceId);
        this.openNewMessageModal();
      }
    });
  }

  loadSelectedAgence(agenceId: string): void {
    this.agenceService.getAgenceById(agenceId).subscribe({
      next: (agence) => {
        this.selectedAgence = agence;
      },
      error: (err) => {
        console.error('Error loading selected agency:', err);
        this.error = 'Failed to load agency details.';
      }
    });
  }

  loadMessages(): void {
    this.loading = true;
    this.error = null;
    this.messageService.getReceivedMessages().subscribe({
      next: (messages) => {
        this.receivedMessages = messages;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading received messages:', err);
        this.error = 'Failed to load received messages.';
        this.loading = false;
      }
    });

    this.messageService.getSentMessages().subscribe({
      next: (messages) => {
        this.sentMessages = messages;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading sent messages:', err);
        this.error = 'Failed to load sent messages.';
        this.loading = false;
      }
    });
  }

  loadAgences(): void {
    this.agenceService.getAllAgences().subscribe({
      next: (agences) => {
        this.agences = agences;
      },
      error: (err) => {
        console.error('Error loading agencies:', err);
        this.error = 'Failed to load agencies for new message.';
      }
    });
  }

  showConversation(messageId: string): void {
    console.log('Navigating to conversation with ID:', messageId);
    this.router.navigate(['/conversation', messageId]);
  }

  openNewMessageModal(): void {
    this.showNewMessageModal = true;
    this.newMessageContent = '';
    this.newMessageSubject = '';
    if (!this.selectedRecipientAgenceId) {
      this.selectedRecipientAgenceId = '';
      this.selectedAgence = null;
    }
    this.error = null;
    this.successMessage = null;
  }

  closeNewMessageModal(): void {
    this.showNewMessageModal = false;
    this.selectedRecipientAgenceId = '';
    this.selectedAgence = null;
    this.router.navigate([], {
      queryParams: { recipientAgenceId: null },
      queryParamsHandling: 'merge'
    });
  }

  sendNewMessage(): void {
    if (!this.newMessageContent.trim()) {
      this.error = 'Message content cannot be empty.';
      return;
    }

    let messageDto: CreateMessageDto = {
      contenu: this.newMessageContent,
      sujet: this.newMessageSubject || undefined,
    };

    if (this.authService.currentUser) {
      if (!this.selectedRecipientAgenceId) {
        this.error = 'Please select an agency to send your message.';
        return;
      }
      messageDto.agenceId = this.selectedRecipientAgenceId;
    } else {
      this.error = 'You must be logged in to send messages.';
      return;
    }

    this.loading = true;
    this.error = null;
    this.successMessage = null;

    this.messageService.sendNewMessage(messageDto).subscribe({
      next: (message) => {
        this.successMessage = 'Message sent successfully!';
        this.closeNewMessageModal();
        this.loadMessages();
      },
      error: (err) => {
        console.error('Error sending new message:', err);
        this.error = err.error?.message || 'Failed to send message.';
        this.loading = false;
      }
    });
  }

  truncateContent(content: string): string {
    const maxLength = 100;
    if (content.length > maxLength) {
      return content.substring(0, maxLength) + '...';
    }
    return content;
  }

  getMessageRecipient(message: Message): string {
    if (this.activeTab === 'sent') {
      // For sent messages, show the recipient
      if (message.agence) {
        return `À: ${message.agence.nom}`;
      } else if (message.destinataire) {
        return `À: ${message.destinataire.nom} ${message.destinataire.prenom}`;
      }
      return 'À: Destinataire inconnu';
    } else {
      // For received messages, show the sender
      if (message.expediteur) {
        return `De: ${message.expediteur.nom} ${message.expediteur.prenom}`;
      }
      return 'De: Expéditeur inconnu';
    }
  }

  isSentByCurrentUser(message: Message): boolean {
    return this.authService.currentUser?.id === message.expediteur?.id;
  }
} 