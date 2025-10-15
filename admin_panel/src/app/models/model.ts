export interface Model {
    id?: string
    nom: string
    marqueId: string
    marque?: {
        id: string
        nom: string
    }
    description?: string
    createdAt?: string
    updatedAt?: string
} 