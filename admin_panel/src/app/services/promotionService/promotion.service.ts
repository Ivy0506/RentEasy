import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import type { Vehicule } from '../../models/vehicule';

export interface Promotion {
    id: number;
    pourcentage: number;
    disponibilite: boolean;
    status: 'actif' | 'inactif';
    vehiculeId: number;
    adminAgenceId: string;
    createdAt?: string;
    updatedAt?: string;
    startDate?: string;
    endDate?: string;
    vehicule?: any;
}

@Injectable({
    providedIn: 'root'
})
export class PromotionService {
    private apiUrl = environment.apiUrl;

    constructor(private http: HttpClient) { }

    // Get promotion for a vehicule
    getPromotion(vehiculeId: string): Observable<Promotion | null> {
        return this.http.get<any>(`${this.apiUrl}/promotions/vehicule/${vehiculeId}`).pipe(
            map(vehicle => {
                if (!vehicle || !vehicle.hasPromotion) return null;
                return {
                    id: vehicle.promotionId,
                    pourcentage: vehicle.pourcentageReduction,
                    disponibilite: true, // or use a field if available
                    status: 'actif',     // or use a field if available
                    vehiculeId: vehicle.id,
                    adminAgenceId: vehicle.agence?.adminAgenceId || '',
                    createdAt: vehicle.createdAt,
                    updatedAt: vehicle.updatedAt,
                    startDate: vehicle.promotionStartDate, // if available
                    endDate: vehicle.promotionEndDate      // if available
                } as Promotion;
            }),
            catchError(error => {
                console.error('Error getting promotion:', error);
                return of(null);
            })
        );
    }

    // Add or update promotion
    savePromotion(vehiculeId: string, promotion: Partial<Promotion>): Observable<Promotion> {
        // Ensure numeric values are properly typed and always include dates as ISO strings if present
        const promotionToSave: Partial<Promotion> = {
            ...promotion,
            vehiculeId: Number(vehiculeId),
            pourcentage: Number(promotion.pourcentage),
            startDate: promotion.startDate ? new Date(promotion.startDate).toISOString() : undefined,
            endDate: promotion.endDate ? new Date(promotion.endDate).toISOString() : undefined
        };
        return this.http.post<Promotion>(`${this.apiUrl}/promotions`, promotionToSave);
    }

    // Delete promotion
    deletePromotion(vehiculeId: string): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/promotions/vehicule/${vehiculeId}`);
    }

    // Helper methods for promotion calculations
    getPromotionPercentage(vehicule: Vehicule): number {
        if (!vehicule.promotion) return 0;
        return vehicule.promotion.pourcentage || 0;
    }

    getPromotionPrice(vehicule: Vehicule): number | null {
        const percentage = this.getPromotionPercentage(vehicule);
        const originalPrice = vehicule.tarifJournalier || vehicule.prix;

        if (percentage > 0 && originalPrice) {
            return +(originalPrice * (1 - percentage / 100)).toFixed(2);
        }
        return null;
    }

    hasActivePromotion(vehicule: Vehicule): boolean {
        if (!vehicule.promotion) return false;

        const now = new Date();
        const startDate = vehicule.promotion.startDate ? new Date(vehicule.promotion.startDate) : null;
        const endDate = vehicule.promotion.endDate ? new Date(vehicule.promotion.endDate) : null;

        return vehicule.promotion.status === 'actif' &&
            vehicule.promotion.disponibilite &&
            (!startDate || startDate <= now) &&
            (!endDate || endDate >= now);
    }

    // Attach promotion data to a vehicule
    attachPromotionToVehicule(vehicule: Vehicule, promotion: Promotion | null): Vehicule {
        if (promotion) {
            // Ensure all promotion data is properly typed
            vehicule.promotion = {
                id: Number(promotion.id),
                pourcentage: Number(promotion.pourcentage),
                disponibilite: Boolean(promotion.disponibilite),
                status: promotion.status as 'actif' | 'inactif',
                vehiculeId: Number(promotion.vehiculeId),
                adminAgenceId: promotion.adminAgenceId,
                createdAt: promotion.createdAt,
                updatedAt: promotion.updatedAt,
                startDate: promotion.startDate,
                endDate: promotion.endDate
            };

            // Calculate derived values
            vehicule.hasPromotion = true;
            vehicule.pourcentageReduction = vehicule.promotion.pourcentage;
            vehicule.prixPromo = this.getPromotionPrice(vehicule);
            vehicule.prixOriginal = vehicule.tarifJournalier || vehicule.prix;
        } else {
            // Clear promotion data
            vehicule.promotion = undefined;
            vehicule.hasPromotion = false;
            vehicule.pourcentageReduction = 0;
            vehicule.prixPromo = null;
            vehicule.prixOriginal = vehicule.tarifJournalier || vehicule.prix;
        }
        return vehicule;
    }

    // Attach promotions to multiple vehicules
    attachPromotionsToVehicules(vehicules: Vehicule[]): Observable<Vehicule[]> {
        if (!vehicules?.length) return of(vehicules);

        const promotionRequests = vehicules.map(vehicule =>
            this.getPromotion(String(vehicule.id)).pipe(
                map(promotion => this.attachPromotionToVehicule(vehicule, promotion)),
                catchError(error => {
                    console.error(`Error fetching promotion for vehicule ${vehicule.id}:`, error);
                    return of(this.attachPromotionToVehicule(vehicule, null));
                })
            )
        );

        return new Observable<Vehicule[]>(observer => {
            let completed = 0;
            const results: Vehicule[] = new Array(vehicules.length);

            promotionRequests.forEach((request, index) => {
                request.subscribe({
                    next: (vehicule) => {
                        results[index] = vehicule;
                        completed++;
                        if (completed === promotionRequests.length) {
                            observer.next(results);
                            observer.complete();
                        }
                    },
                    error: (error) => {
                        console.error(`Error in promotion request ${index}:`, error);
                        results[index] = vehicules[index];
                        completed++;
                        if (completed === promotionRequests.length) {
                            observer.next(results);
                            observer.complete();
                        }
                    }
                });
            });
        });
    }

    // Get all promotions
    getAllPromotions(): Observable<Promotion[]> {
        return this.http.get<Promotion[]>(`${this.apiUrl}/promotions`);
    }

    // Get all promotions for a specific vehicle
    getAllPromotionsForVehicule(vehiculeId: string | number) {
        return this.http.get<any[]>(`${this.apiUrl}/promotions/vehicule/${vehiculeId}/all`);
    }

    // Update a promotion by ID
    updatePromotion(promotionId: string | number, payload: any) {
        return this.http.put<any>(`${this.apiUrl}/promotions/${promotionId}`, payload);
    }
} 