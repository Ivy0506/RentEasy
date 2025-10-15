import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { Client } from '../../../models/client';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-manage-client',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './manage-client.component.html',
  styleUrls: ['./manage-client.component.scss']
})
export class ManageClientComponent implements OnInit {
  @Input() client: Client | null = null;
  @Input() showModal: boolean = false;
  @Output() closeModal = new EventEmitter<{ saved: boolean; client?: Client }>();

  currentClient!: Client;
  isNewClient: boolean = false;

  ngOnInit() {
    if (this.client) {
      this.currentClient = { ...this.client };
      this.isNewClient = false;
    } else {
      this.initializeNewClient();
      this.isNewClient = true;
    }
  }

  initializeNewClient(): void {
    this.currentClient = {
      id: '',
      nom: '',
      prenom: '',
      email: '',
      telephone: '',
      role: 'CLIENT',
      motDePasse: '',
      actif: true
    };
  }

  save(): void {
    this.closeModal.emit({ saved: true, client: this.currentClient });
  }

  cancel(): void {
    this.closeModal.emit({ saved: false });
  }
}
