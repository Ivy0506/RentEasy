import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { ReservationService, Reservation, ReservationStatus } from '../../services/reservation.service';
// ... existing code ...
export class ReservationListComponent implements OnInit, OnDestroy {
// ... existing code ...

  constructor(
    private reservationService: ReservationService,
    private authService: AuthService,
    private router: Router
  ) {}
// ... existing code ...