import { Component, OnInit } from '@angular/core';
import { MessageService } from '../../services/message.service';
import { Message } from '../../models/message.model';
import { AuthService } from '../../services/authService/auth.service';
import { Role } from '../../models/role.enum';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CreateMessageDto } from '../../models/create-message.model';
import { AgenceService } from '../../services/agenceService/agence.service';
import { User } from '../../models/user.model';
import { Agence } from '../../models/agence';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { NewMessageComponent } from '../new-message/new-message.component';

@Component({
  selector: 'app-message-list',
  templateUrl: './message-list.component.html',
  styleUrls: ['./message-list.component.scss'],
  standalone: true,
  imports: [CommonModule, RouterModule, DatePipe, FormsModule, MatDialogModule]
})
export class MessageListComponent implements OnInit {
  messages: Message[] = [];
  isAgencyAdmin = false;
  isSuperAdmin = false;
  showNewMessageModal = false;
  newMessage: CreateMessageDto = {
    contenu: '',
    sujet: '',
    destinataireId: undefined,
    agenceId: undefined
  };
  recipients: User[] = [];
  agencies: Agence[] = [];
  loading = false;
  errorMessage: string | null = null;
  currentUserRole: string | null = null;

  constructor(
    private messageService: MessageService,
    private authService: AuthService,
    private agenceService: AgenceService,
    private router: Router,
    private dialog: MatDialog
  ) {}

  ngOnInit() {
    this.isAgencyAdmin = this.authService.isAdminAgence();
    this.isSuperAdmin = this.authService.isSuperAdmin();
    this.currentUserRole = this.authService.getRole();
    this.loadReceivedMessages();
    this.loadRecipients();
  }

  loadRecipients() {
    if (this.isSuperAdmin) {
      this.authService.getAllAdminAgences().subscribe({
        next: (admins) => {
          this.recipients = admins;
        },
        error: (error) => {
          console.error('Error loading recipients for Super Admin:', error);
          this.errorMessage = 'Failed to load recipients.';
        }
      });
      this.loadAgencies();
    }
  }

  openNewMessageModal() {
    const dialogRef = this.dialog.open(NewMessageComponent, {
      width: '800px',
      maxWidth: '98vw',
      maxHeight: '90vh',
      panelClass: 'new-message-dialog',
      data: {
        recipients: this.recipients,
        agencies: this.agencies,
        currentUserRole: this.currentUserRole
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result === 'sent') {
        this.loadSentMessages();
      }
      this.errorMessage = null;
    });
  }

  loadSentMessages() {
    this.messageService.getSentMessages()
      .subscribe(messages => this.messages = messages);
  }

  loadReceivedMessages() {
    this.messageService.getReceivedMessages()
      .subscribe(messages => this.messages = messages);
  }

  loadSuperAdminMessages() {
    if (this.isSuperAdmin) {
      this.messageService.getSuperAdminMessages()
        .subscribe(messages => this.messages = messages);
    }
  }

  openConversation(message: Message) {
    this.router.navigate(['/messages/conversation', message.id]);
  }

  loadAgencies() {
    this.agenceService.getAllAgences().subscribe({
      next: (agencies: Agence[]) => {
        this.agencies = agencies;
      },
      error: (error) => {
        console.error('Error loading agencies:', error);
      }
    });
  }
} 