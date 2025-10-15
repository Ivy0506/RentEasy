export interface Activity {
    id: string;
    type: 'RESERVATION' | 'VEHICULE' | 'CLIENT' | 'PAIEMENT' | 'MAINTENANCE' | 'AUTRE';
    title: string;
    description: string;
    timestamp: Date;
    agenceId: string;
    metadata?: {
        entityId?: string;
        entityType?: string;
        status?: string;
        amount?: number;
        [key: string]: any;
    };
} 