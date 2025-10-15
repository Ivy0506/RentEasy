import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-reservation-conditions',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './reservation-conditions.component.html',
  styleUrls: ['./reservation-conditions.component.css']
})
export class ReservationConditionsComponent implements OnInit {

  constructor() { }

  ngOnInit(): void {
    // Scroll to top when component initializes
    window.scrollTo(0, 0);
  }
} 