import { Vehicule } from './vehicule.service';
import { Reservation, ReservationStatus } from './reservation.service';

/**
 * Helper class with utility functions for availability checking
 */
export class AvailabilityHelper {
  /**
   * Checks if a vehicle is available for a given date range
   * @param vehicule The vehicle to check
   * @param reservations List of all reservations
   * @param startDate Desired start date (YYYY-MM-DD)
   * @param endDate Desired end date (YYYY-MM-DD)
   * @returns boolean indicating if the vehicle is available
   */
  static isVehicleAvailable(
    vehicule: Vehicule,
    reservations: Reservation[],
    startDate: string,
    endDate: string
  ): boolean {
    // If vehicle is marked as unavailable, return false immediately
    if (!vehicule.disponible) {
      return false;
    }

    // Filter reservations for this vehicle that are active (not cancelled/rejected)
    const activeReservations = reservations.filter(
      r => r.vehiculeId === vehicule.id &&
           r.statut !== ReservationStatus.ANNULEE &&
           r.statut !== ReservationStatus.TERMINEE
    );

    // Format dates for comparison
    const start = new Date(startDate);
    const end = new Date(endDate);

    // Check if there's any reservation that overlaps with the requested period
    return !activeReservations.some(reservation => {
      const reservationStart = new Date(reservation.dateDebut);
      const reservationEnd = new Date(reservation.dateFin);

      // Check for overlap
      return (
        (start >= reservationStart && start < reservationEnd) || // Start date falls within existing reservation
        (end > reservationStart && end <= reservationEnd) || // End date falls within existing reservation
        (start <= reservationStart && end >= reservationEnd) // Requested period completely covers an existing reservation
      );
    });
  }

  /**
   * Filter vehicles based on availability for a given period
   * @param vehicles List of all vehicles
   * @param reservations List of all reservations
   * @param startDate Desired start date (YYYY-MM-DD)
   * @param endDate Desired end date (YYYY-MM-DD)
   * @param agenceId Optional agency ID to filter by
   * @returns List of available vehicles
   */
  static filterAvailableVehicles(
    vehicles: Vehicule[],
    reservations: Reservation[],
    startDate: string,
    endDate: string,
    agenceId?: string
  ): Vehicule[] {
    return vehicles.filter(vehicle => {
      // Filter by agency if specified
      if (agenceId) {
        const numericAgenceId = typeof agenceId === 'string' ? parseInt(agenceId, 10) : agenceId;
        if (vehicle.agenceId !== String(numericAgenceId)) {
          return false;
        }
      }

      // Check availability using the helper method
      return this.isVehicleAvailable(vehicle, reservations, startDate, endDate);
    });
  }

  /**
   * Format a date string to YYYY-MM-DD format
   * @param dateString The date string to format
   * @returns Formatted date string
   */
  static formatDate(dateString: string): string {
    if (!dateString) return '';
    
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      return dateString;
    }
    
    try {
      const date = new Date(dateString);
      return date.toISOString().split('T')[0];
    } catch(e) {
      console.error('Error formatting date:', e);
      return dateString;
    }
  }
} 