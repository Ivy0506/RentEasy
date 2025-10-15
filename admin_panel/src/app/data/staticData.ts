import type { Marque } from "../models/marque"
import type { Modele } from "../models/modele"

export const marques: Marque[] = [
    {
        id: "1",
        nom: "Toyota",
        description: "Marque japonaise de renommée mondiale"
    },
    {
        id: "2",
        nom: "BMW",
        description: "Constructeur automobile allemand de luxe"
    },
    {
        id: "3",
        nom: "Mercedes",
        description: "Marque allemande de voitures de luxe"
    },
    {
        id: "4",
        nom: "Audi",
        description: "Constructeur automobile allemand"
    },
    {
        id: "5",
        nom: "Peugeot",
        description: "Marque française d'automobiles"
    }
]

export const models: Modele[] = [
    // Toyota Models
    {
        id: "1",
        nom: "Corolla",
        marqueId: "1",
        description: "Berline compacte"
    },
    {
        id: "2",
        nom: "Camry",
        marqueId: "1",
        description: "Berline moyenne"
    },
    {
        id: "3",
        nom: "RAV4",
        marqueId: "1",
        description: "SUV compact"
    },
    // BMW Models
    {
        id: "4",
        nom: "Série 3",
        marqueId: "2",
        description: "Berline compacte"
    },
    {
        id: "5",
        nom: "X5",
        marqueId: "2",
        description: "SUV de luxe"
    },
    // Mercedes Models
    {
        id: "6",
        nom: "Classe C",
        marqueId: "3",
        description: "Berline compacte"
    },
    {
        id: "7",
        nom: "GLC",
        marqueId: "3",
        description: "SUV compact"
    },
    // Audi Models
    {
        id: "8",
        nom: "A4",
        marqueId: "4",
        description: "Berline compacte"
    },
    {
        id: "9",
        nom: "Q5",
        marqueId: "4",
        description: "SUV compact"
    },
    // Peugeot Models
    {
        id: "10",
        nom: "308",
        marqueId: "5",
        description: "Berline compacte"
    },
    {
        id: "11",
        nom: "3008",
        marqueId: "5",
        description: "SUV compact"
    }
] 