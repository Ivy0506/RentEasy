import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vehicule } from '../vehicule/entities/vehicule.entity';
import { Marque } from '../vehicule/entities/marque.entity';
import { Modele } from '../vehicule/entities/modele.entity';
import { Agence } from '../agence/entities/agence.entity';
import { Option } from '../options/entities/option.entity';
import { Promotion } from '../promotions/entites/promotions.entity';
import { Parametres } from '../parametres/entities/parametres.entity';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class ChatbotService {
  private readonly AI_API_URL: string;

  constructor(
    @InjectRepository(Vehicule)
    private vehiculeRepository: Repository<Vehicule>,
    @InjectRepository(Marque)
    private marqueRepository: Repository<Marque>,
    @InjectRepository(Modele)
    private modeleRepository: Repository<Modele>,
    @InjectRepository(Agence)
    private agenceRepository: Repository<Agence>,
    @InjectRepository(Option)
    private optionRepository: Repository<Option>,
    @InjectRepository(Promotion)
    private promotionRepository: Repository<Promotion>,
    @InjectRepository(Parametres)
    private parametresRepository: Repository<Parametres>,
    private configService: ConfigService,
  ) {
    // URL locale d'Ollama
    this.AI_API_URL = this.configService.get<string>('OLLAMA_API_URL') || 'http://localhost:11434/api/generate';
  }

  private async retrieveVehicles(query: string): Promise<Vehicule[]> {
    const currentYear = new Date().getFullYear();
    const queryBuilder = this.vehiculeRepository
      .createQueryBuilder('vehicule')
      .leftJoinAndSelect('vehicule.modele', 'modele')
      .leftJoinAndSelect('vehicule.marque', 'marque')
      .leftJoinAndSelect('vehicule.categorie', 'categorie');

    // Filtres basés sur les mots-clés de la question
    if (query.toLowerCase().includes('diesel')) {
      queryBuilder.andWhere('vehicule.carburant = :carburant', { carburant: 'Diesel' });
    }
    if (query.toLowerCase().includes('moins de 5 ans') || query.toLowerCase().includes('5 ans')) {
      queryBuilder.andWhere('vehicule.annee >= :minYear', { minYear: currentYear - 5 });
    }
    if (query.toLowerCase().includes('disponible')) {
      queryBuilder.andWhere('vehicule.disponible = :disponible', { disponible: true });
    }

    return queryBuilder.getMany();
  }

  private buildPrompt(question: string, vehicles: Vehicule[]): string {
    const vehicleContext = vehicles.map(vehicle => ({
      id: vehicle.id,
      marque: vehicle.marque?.nom,
      modele: vehicle.modele?.nom,
      categorie: vehicle.categorie?.nom,
      tarifJournalier: vehicle.tarifJournalier,
      disponible: vehicle.disponible,
      transmission: vehicle.transmission,
      carburant: vehicle.carburant,
      boite: vehicle.boite,
      kilometrage: vehicle.kilometrage,
      annee: vehicle.annee
    }));

    return `
    Contexte: Vous êtes un assistant virtuel pour une agence de location de voitures.
    Voici les véhicules disponibles dans notre flotte qui correspondent aux critères de recherche:
    ${JSON.stringify(vehicleContext, null, 2)}

    Question de l'utilisateur: ${question}

    Instructions pour la réponse:
    1. Soyez concis et direct dans vos réponses
    2. Si la question concerne les marques disponibles, listez uniquement les marques uniques
    3. Si la question concerne les modèles, listez uniquement les modèles demandés
    4. N'incluez les détails (prix, disponibilité, etc.) que si explicitement demandés
    5. Évitez les suggestions non sollicitées
    6. Limitez votre réponse à 2-3 phrases maximum

    Veuillez fournir une réponse concise et pertinente en vous basant sur les informations des véhicules disponibles.
    `;
  }

  private async generateResponse(prompt: string): Promise<string> {
    try {
      const response = await axios.post(
        this.AI_API_URL,
        {
          model: "mistral",
          prompt: prompt,
          stream: false
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );

      return response.data.response.trim();
    } catch (error) {
      console.error('Erreur lors de la génération de la réponse:', error);
      throw new Error('Impossible de générer une réponse à ce moment. Assurez-vous qu\'Ollama est en cours d\'exécution.');
    }
  }

  private async handleSpecificQuestions(question: string): Promise<string | null> {
    const lowerQuestion = question.toLowerCase();

    // 🔍 Questions générales :
    if (lowerQuestion.includes('types de véhicules proposez-vous') || lowerQuestion.includes('types de voitures')) {
      const categories = await this.vehiculeRepository
        .createQueryBuilder('vehicule')
        .leftJoinAndSelect('vehicule.categorie', 'categorie')
        .select('DISTINCT categorie.nom')
        .getRawMany();
      
      const categoriesList = categories.map(c => c.categorie_nom).join(', ');
      return `Nous proposons une large gamme de véhicules, incluant les catégories suivantes : ${categoriesList}.`;
    }

    if (lowerQuestion.includes('horaires d\'ouverture') || lowerQuestion.includes('horaires') || lowerQuestion.includes('quand êtes-vous ouvert')) {
      const agences = await this.agenceRepository.find();
      if (agences.length > 0) {
        const firstAgence = agences[0];
        // Convert string time to Date object for toLocaleTimeString
        const openTime = new Date(`2000-01-01T${firstAgence.horairesOuverture}`).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        const closeTime = new Date(`2000-01-01T${firstAgence.horairesFermeture}`).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        return `Nos agences sont généralement ouvertes du lundi au samedi, de ${openTime} à ${closeTime}. Veuillez vérifier les horaires spécifiques de chaque agence sur notre site.`;
      } else {
        return `Nous n\'avons pas pu récupérer les horaires pour le moment. Veuillez contacter notre service client pour plus d\'informations.`;
      }
    }

    if (lowerQuestion.includes('agences dans d\'autres villes') || lowerQuestion.includes('autres villes') || lowerQuestion.includes('où êtes-vous')) {
      const agences = await this.agenceRepository.find({ select: ['ville'] });
      const cities = [...new Set(agences.map(agence => agence.ville))]; // Get unique cities
      if (cities.length > 0) {
        return `Nous avons des agences dans les villes suivantes : ${cities.join(', ')}.`;
      } else {
        return `Nous n\'avons pas d\'informations sur d\'autres agences pour le moment.`;
      }
    }

    if (lowerQuestion.includes('modifier ou annuler ma réservation') || lowerQuestion.includes('modifier ma réservation') || lowerQuestion.includes('annuler ma réservation')) {
      return `Vous pouvez modifier ou annuler votre réservation en vous connectant à votre espace client sur notre site web, ou en contactant directement notre service client avec votre numéro de réservation. Des conditions spécifiques peuvent s\'appliquer.`;
    }

    if (lowerQuestion.includes('documents nécessaires pour louer') || lowerQuestion.includes('documents pour louer')) {
      return `Pour louer une voiture, vous aurez généralement besoin d\'une pièce d\'identité valide (carte d\'identité ou passeport), d\'un permis de conduire valide et d\'une carte de crédit au nom du conducteur principal pour le dépôt de garantie.`;
    }

    // 🚗 Questions sur les véhicules :
    if (lowerQuestion.includes('voiture est la plus économique pour un long trajet') || lowerQuestion.includes('voiture économique')) {
      const economicalVehicles = await this.vehiculeRepository.find({
        where: { disponible: true },
        order: { tarifJournalier: 'ASC' }, // Assuming lower daily rate means more economical
        take: 3, // Get top 3 most economical
        relations: ['marque', 'modele', 'categorie']
      });
      
      if (economicalVehicles.length > 0) {
        const context = economicalVehicles.map(v => 
          `'''${v.marque.nom} ${v.modele.nom} (${v.categorie.nom}) - ${v.tarifJournalier}€/jour, Carburant: ${v.carburant}'''`
        ).join('\n');
        // Pass this context to Llama for a more nuanced answer
        const prompt = this.buildPrompt(question, economicalVehicles);
        return await this.generateResponse(prompt);
      } else {
        return `Je n\'ai pas trouvé de véhicules disponibles qui correspondent à cette description pour le moment.`;
      }
    }

    if (lowerQuestion.includes('voitures automatiques')) {
      const automaticVehicles = await this.vehiculeRepository.find({
        where: { transmission: 'Automatique', disponible: true },
        relations: ['marque', 'modele'],
        order: { tarifJournalier: 'ASC' }
      });
      if (automaticVehicles.length > 0) {
        const vehicleList = automaticVehicles.slice(0, 5).map(v => 
          `'''${v.marque.nom} ${v.modele.nom} (${v.tarifJournalier}€/jour)'''`
        ).join('\n');
        return `Oui, nous avons des voitures automatiques disponibles, par exemple :\n${vehicleList}\nPour voir la liste complète, consultez notre site.`;
      } else {
        return `Nous n\'avons pas de voitures automatiques disponibles pour le moment.`;
      }
    }

    if (lowerQuestion.includes('suv ou voitures de luxe') || lowerQuestion.includes('suv') || lowerQuestion.includes('luxe')) {
      const luxuryVehicles = await this.vehiculeRepository.find({
        where: [
          { categorie: { nom: 'SUV' }, disponible: true },
          { categorie: { nom: 'Luxe' }, disponible: true } // Assuming 'Luxe' is a category name
        ],
        relations: ['marque', 'modele', 'categorie'],
        order: { tarifJournalier: 'DESC' },
        take: 5
      });

      if (luxuryVehicles.length > 0) {
        const vehicleList = luxuryVehicles.map(v => 
          `'''${v.marque.nom} ${v.modele.nom} (${v.categorie.nom}) - ${v.tarifJournalier}€/jour'''`
        ).join('\n');
        return `Oui, nous proposons des véhicules de type SUV et de luxe. Voici quelques exemples :\n${vehicleList}\nVisitez notre site pour explorer toutes les options.`;
      } else {
        return `Actuellement, nous n\'avons pas de SUV ou de voitures de luxe disponibles.`;
      }
    }

    if (lowerQuestion.includes('kilométrage maximum autorisé') || lowerQuestion.includes('limite de kilométrage')) {
      // The 'parametres' entity does not have a 'nom' or 'valeur' property for 'kilometrage_maximum'.
      // Providing a general answer for now.
      return `Le kilométrage est généralement illimité sur nos locations standard. Pour certaines offres spécifiques, une limite peut s\'appliquer. Veuillez vérifier les conditions de votre contrat.`;
    }

    if (lowerQuestion.includes('climatisation') || lowerQuestion.includes('gps')) {
      let response = [];
      if (lowerQuestion.includes('climatisation')) {
        response.push(`La climatisation est disponible dans la plupart de nos véhicules.`);
      }
      if (lowerQuestion.includes('gps')) {
        const gpsOption = await this.optionRepository.findOne({ where: { nom: 'GPS' } }); // Assuming an option named 'GPS'
        if (gpsOption) {
          response.push(`Un GPS est disponible en option pour ${gpsOption.tarif}€/jour.`);
        } else {
          response.push(`Un GPS peut être disponible en option. Veuillez vérifier la disponibilité lors de la réservation.`);
        }
      }
      return response.join(' ');
    }

    // 💰 Questions sur les prix et promotions :
    if (lowerQuestion.includes('tarif journalier') || lowerQuestion.includes('prix journalier') || lowerQuestion.includes('combien coûte une voiture par jour')) {
      // This is a general question, so providing a general range or advising to check the website
      return `Nos tarifs journaliers varient en fonction du modèle, de la catégorie du véhicule et de la durée de location. Vous pouvez consulter les tarifs exacts sur notre site web lors de votre recherche.`;
    }

    if (lowerQuestion.includes('offres ou réductions disponibles') || lowerQuestion.includes('promotion') || lowerQuestion.includes('réduction')) {
      const activePromotions = await this.promotionRepository.find({
        where: { disponibilite: true, endDate: null, startDate: null }, // Using correct property names
        relations: ['vehicule'] // Load related vehicles for context
      });

      if (activePromotions.length > 0) {
        const promotionDetails = activePromotions.map(p => 
          `'''${p.pourcentage}% de réduction sur ${p.vehicule ? p.vehicule.marque.nom + ' ' + p.vehicule.modele.nom : 'certains véhicules'}.
          Valable jusqu\'au ${p.endDate ? p.endDate.toLocaleDateString('fr-FR') : 'une date indéfinie'}.'''`
        ).join('\n');
        return `Oui, nous avons des promotions en cours ! Par exemple :\n${promotionDetails}\nVisitez notre section promotions sur le site pour tous les détails.`;
      } else {
        return `Actuellement, nous n\'avons pas d\'offres spéciales ou de réductions actives. Restez informé en consultant régulièrement notre site !`;
      }
    }

    if (lowerQuestion.includes('calculés les frais de location') || lowerQuestion.includes('comment sont calculés les frais')) {
      return `Les frais de location sont calculés en fonction de la durée de la location, de la catégorie du véhicule choisi, des options supplémentaires (GPS, siège bébé, etc.) et de l\'assurance sélectionnée.`;
    }

    if (lowerQuestion.includes('caution à payer') || lowerQuestion.includes('dépôt de garantie')) {
      return `Oui, un dépôt de garantie (caution) est requis au moment de la prise en charge du véhicule. Le montant varie en fonction de la catégorie du véhicule et de l\'assurance souscrite. Il est remboursé après la restitution du véhicule, sous réserve de l\'état du véhicule.`;
    }

    if (lowerQuestion.includes('carburant est inclus') || lowerQuestion.includes('carburant inclus')) {
      return `Le carburant n\'est généralement pas inclus dans le prix de la location. Le véhicule est remis avec un certain niveau de carburant et doit être retourné avec le même niveau. Des frais peuvent s\'appliquer si le niveau est inférieur.`;
    }

    // 🛡️ Questions sur l'assurance et la sécurité :
    if (lowerQuestion.includes('assurance est incluse') || lowerQuestion.includes('assurance incluse')) {
      return `Oui, une assurance de base est incluse dans chaque location. Elle couvre les dommages causés au véhicule et la responsabilité civile.`;
    }

    if (lowerQuestion.includes('que se passe-t-il en cas d\'accident') || lowerQuestion.includes('cas d\'accident')) {
      return `En cas d\'accident, vous devrez payer la franchise si vous n\'avez pas souscrit d\'assurance complémentaire. La franchise varie selon le type de véhicule. Veuillez contacter notre assistance 24h/24 en cas d\'accident.`;
    }

    if (lowerQuestion.includes('ajouter une assurance complémentaire') || lowerQuestion.includes('assurance supplémentaire')) {
      return `Oui, nous proposons plusieurs options d\'assurance complémentaire pour réduire la franchise et augmenter la couverture. Vous pouvez les choisir lors de la réservation sur notre site.`;
    }

    if (lowerQuestion.includes('couvert en cas de vol') || lowerQuestion.includes('couverture vol')) {
      return `Oui, le vol du véhicule est généralement couvert par l\'assurance de base, sous réserve des conditions du contrat. Des options d\'assurance complémentaire peuvent offrir une couverture plus étendue.`;
    }

    // 🔹 Intention 1 : Conditions de location
    if (lowerQuestion.includes('documents nécessaires') || lowerQuestion.includes('papiers requis')) {
      return `Pour louer une voiture, vous devez présenter :
1. Une pièce d'identité valide (carte d'identité ou passeport)
2. Un permis de conduire en cours de validité
3. Une carte bancaire au nom du conducteur principal
4. Un justificatif de domicile récent (moins de 3 mois)`;
    }

    if (lowerQuestion.includes('sans carte de crédit') || lowerQuestion.includes('sans carte bancaire')) {
      return `Le paiement par carte bancaire est obligatoire pour la location. C'est une mesure de sécurité qui nous permet de garantir la location.`;
    }

    if (lowerQuestion.includes('jeune conducteur') || lowerQuestion.includes('jeunes conducteurs')) {
      return `Nous proposons des options spéciales pour les jeunes conducteurs :
- Âge minimum : 21 ans
- Permis obtenu depuis au moins 1 an
- Un supplément jeune conducteur peut s'appliquer
Contactez notre service client pour plus de détails sur les conditions spécifiques.`;
    }

    if (lowerQuestion.includes('pour quelqu\'un d\'autre') || lowerQuestion.includes('au nom de')) {
      return `La location doit être effectuée au nom du conducteur principal. Tous les documents (permis, carte bancaire) doivent être au nom de cette personne.`;
    }

    // 🔹 Intention 2 : Réservation
    if (lowerQuestion.includes('réserver') || lowerQuestion.includes('réservation')) {
      if (lowerQuestion.includes('modifier') || lowerQuestion.includes('changer')) {
        return `Vous pouvez modifier votre réservation jusqu'à 24h avant la date de début. Pour cela, connectez-vous à votre compte ou contactez notre service client.`;
      }
      if (lowerQuestion.includes('annuler')) {
        return `Vous pouvez annuler votre réservation gratuitement jusqu'à 24h avant la date de début. Passé ce délai, des frais d'annulation peuvent s'appliquer.`;
      }
      if (lowerQuestion.includes('temps') || lowerQuestion.includes('avance')) {
        return `Nous vous conseillons de réserver au moins 48h à l'avance pour garantir la disponibilité. Les réservations de dernière minute sont possibles selon les disponibilités.`;
      }
      return `Pour réserver une voiture, vous pouvez :
1. Utiliser notre site web ou application mobile
2. Appeler notre service client
3. Vous rendre dans l'une de nos agences`;
    }

    // 🔹 Intention 3 : Tarifs et paiements
    if (lowerQuestion.includes('tarif') || lowerQuestion.includes('prix') || lowerQuestion.includes('combien')) {
      if (lowerQuestion.includes('frais cachés')) {
        return `Nos tarifs sont transparents. Le prix affiché inclut :
- L'assurance de base
- Le kilométrage illimité
- Les taxes
Des options supplémentaires (GPS, siège enfant, etc.) peuvent être ajoutées à votre demande.`;
      }
      if (lowerQuestion.includes('espèces') || lowerQuestion.includes('cash')) {
        return `Le paiement en espèces n'est pas accepté pour des raisons de sécurité. Nous acceptons uniquement les paiements par carte bancaire.`;
      }
      if (lowerQuestion.includes('en ligne') || lowerQuestion.includes('paiement en ligne')) {
        return `Oui, vous pouvez payer en ligne de manière sécurisée par carte bancaire lors de la réservation.`;
      }
      return `Nos tarifs varient selon :
- La catégorie du véhicule
- La durée de location
- La saison
- Les options choisies
Consultez notre site web pour voir les tarifs en temps réel.`;
    }

    // 🔹 Intention 4 : Véhicules disponibles
    if (lowerQuestion.includes('types de voitures') || lowerQuestion.includes('types de véhicules')) {
      const categories = await this.vehiculeRepository
        .createQueryBuilder('vehicule')
        .leftJoinAndSelect('vehicule.categorie', 'categorie')
        .select('DISTINCT categorie.nom')
        .getRawMany();
      
      const categoriesList = categories.map(c => c.categorie_nom).join(', ');
      return `Nous proposons une large gamme de véhicules : ${categoriesList}. La climatisation est disponible dans la plupart de nos véhicules.`;
    }

    if (lowerQuestion.includes('climatisation')) {
      return `La climatisation est disponible dans la plupart de nos véhicules. Vous pouvez vérifier cette option lors de la réservation.`;
    }

    if (lowerQuestion.includes('automatique')) {
      const vehicles = await this.vehiculeRepository.find({
        where: { transmission: 'Automatique', disponible: true },
        relations: ['marque', 'modele'],
        order: { tarifJournalier: 'ASC' }
      });
      const vehicleList = vehicles.slice(0, 3).map(v => 
        `${v.marque.nom} ${v.modele.nom} - ${v.tarifJournalier}€/jour`
      ).join('\n');
      return `Voici nos véhicules automatiques disponibles :\n${vehicleList}`;
    }

    if (lowerQuestion.includes('choisir la marque') || lowerQuestion.includes('choisir le modèle')) {
      return `Lors de la réservation, vous pouvez choisir une catégorie de véhicule. La marque et le modèle exacts dépendront des disponibilités au moment de la location.`;
    }

    // 🔹 Intention 5 : Livraison et retour
    if (lowerQuestion.includes('récupérer') || lowerQuestion.includes('retourner')) {
      if (lowerQuestion.includes('livraison')) {
        return `Nous proposons un service de livraison à domicile selon disponibilité. Des frais supplémentaires peuvent s'appliquer. Contactez notre service client pour plus d'informations.`;
      }
      if (lowerQuestion.includes('autre ville')) {
        return `Le retour dans une autre ville est possible moyennant un supplément. Contactez notre service client pour connaître les conditions et tarifs.`;
      }
      if (lowerQuestion.includes('plein') || lowerQuestion.includes('carburant')) {
        return `Merci de rendre la voiture avec le même niveau de carburant qu'à la remise. Si la voiture a été remise avec le plein, elle doit être rendue avec le plein.`;
      }
      return `Vous pouvez récupérer et retourner votre véhicule dans l'une de nos agences. L'adresse exacte vous sera communiquée lors de la confirmation de réservation.`;
    }

    // 🔹 Intention 6 : Support et assistance
    if (lowerQuestion.includes('problème') || lowerQuestion.includes('panne') || lowerQuestion.includes('accident')) {
      return `En cas d'urgence (panne ou accident) :
1. Contactez immédiatement notre assistance 24h/24
2. Suivez les instructions de l'assistance
3. Ne quittez pas les lieux sans autorisation en cas d'accident`;
    }

    if (lowerQuestion.includes('service client') || lowerQuestion.includes('contacter')) {
      return `Notre service client est disponible :
- Par téléphone : 24/7
- Par email : support@location.com
- Dans nos agences : du lundi au samedi`;
    }

    if (lowerQuestion.includes('connecter') || lowerQuestion.includes('connexion')) {
      return `Si vous avez des problèmes de connexion :
1. Essayez de réinitialiser votre mot de passe
2. Vérifiez votre connexion internet
3. Contactez notre support technique si le problème persiste`;
    }

    // 🔹 Intention 7 : Données de location
    if (lowerQuestion.includes('réservations passées') || lowerQuestion.includes('historique')) {
      return `Vous pouvez consulter vos réservations passées dans votre espace client, rubrique "Mes réservations".`;
    }

    if (lowerQuestion.includes('modifier') && (lowerQuestion.includes('informations') || lowerQuestion.includes('profil'))) {
      return `Vous pouvez modifier vos informations personnelles depuis votre espace client, dans la rubrique "Mon profil".`;
    }

    // Gestion des questions sur les marques
    if (lowerQuestion.includes('marques disponibles')) {
      const marques = await this.marqueRepository.find({
        where: { active: true },
        order: { nom: 'ASC' }
      });
      const marquesList = marques.map(m => m.nom).join(', ');
      return `Les marques disponibles sont : ${marquesList}.`;
    }

    // Gestion des questions sur les modèles
    if (lowerQuestion.includes('modèles disponibles')) {
      const modeles = await this.modeleRepository.find({
        where: { active: true },
        relations: ['marque'],
        order: { nom: 'ASC' }
      });
      const modelesList = modeles.map(m => `${m.nom} (${m.marque.nom})`).join(', ');
      return `Les modèles disponibles sont : ${modelesList}.`;
    }

    // Gestion des questions sur les modèles d'une marque spécifique
    const marqueMatch = lowerQuestion.match(/modèles (?:de|pour|d'|du) (?:la |l'|le |les )?marque ([a-zA-Z]+)/i);
    if (marqueMatch) {
      const marqueNom = marqueMatch[1];
      const marque = await this.marqueRepository.findOne({
        where: { nom: marqueNom, active: true }
      });
      
      if (marque) {
        const modeles = await this.modeleRepository.find({
          where: { marque: { id: marque.id }, active: true },
          order: { nom: 'ASC' }
        });
        const modelesList = modeles.map(m => m.nom).join(', ');
        return `Les modèles disponibles pour la marque ${marque.nom} sont : ${modelesList}.`;
      }
    }

    // Gestion des questions sur les meilleurs véhicules pour une destination
    const destinationMatch = lowerQuestion.match(/meilleur(?:s)? (?:véhicule|voiture|auto)(?:s)? (?:pour|à|en) ([a-zA-Z\s]+)/i);
    if (destinationMatch) {
      const destination = destinationMatch[1].trim().toLowerCase();
      
      // Récupérer tous les véhicules disponibles avec leurs relations
      const vehicles = await this.vehiculeRepository.find({
        where: { disponible: true },
        relations: ['marque', 'modele', 'categorie'],
        order: { tarifJournalier: 'ASC' }
      });

      // Logique de recommandation basée sur la destination
      let recommendedVehicles = vehicles;
      
      // Filtres basés sur la destination
      if (destination.includes('montagne') || destination.includes('campagne')) {
        // Pour la montagne/campagne : privilégier les SUV et 4x4
        recommendedVehicles = vehicles.filter(v => 
          v.categorie?.nom.toLowerCase().includes('suv') || 
          v.categorie?.nom.toLowerCase().includes('4x4')
        );
      } else if (destination.includes('ville') || destination.includes('urbain')) {
        // Pour la ville : privilégier les petites voitures économiques
        recommendedVehicles = vehicles.filter(v => 
          v.categorie?.nom.toLowerCase().includes('citadine') || 
          v.categorie?.nom.toLowerCase().includes('compact')
        );
      } else if (destination.includes('plage') || destination.includes('mer')) {
        // Pour la plage : privilégier les cabriolets et les SUV
        recommendedVehicles = vehicles.filter(v => 
          v.categorie?.nom.toLowerCase().includes('cabriolet') || 
          v.categorie?.nom.toLowerCase().includes('suv')
        );
      } else if (destination.includes('voyage') || destination.includes('longue distance')) {
        // Pour les longs trajets : privilégier les berlines confortables
        recommendedVehicles = vehicles.filter(v => 
          v.categorie?.nom.toLowerCase().includes('berline') || 
          v.categorie?.nom.toLowerCase().includes('break')
        );
      }

      // Si aucun véhicule ne correspond aux critères spécifiques, retourner les 3 moins chers
      if (recommendedVehicles.length === 0) {
        recommendedVehicles = vehicles.slice(0, 3);
      } else {
        // Sinon, prendre les 3 premiers de la liste filtrée
        recommendedVehicles = recommendedVehicles.slice(0, 3);
      }

      // Formater la réponse
      const vehicleList = recommendedVehicles.map(v => 
        `${v.marque.nom} ${v.modele.nom} (${v.categorie?.nom || 'Non catégorisé'}) - ${v.tarifJournalier}€/jour`
      ).join('\n');

      return `Pour votre destination "${destination}", voici nos meilleures recommandations :\n${vehicleList}`;
    }

    // 🔹 Intention 8 : Conversation générale / courtoisie
    const greetings = ['salut', 'bonjour', 'bonsoir', 'coucou', 'hello', 'hi'];
    const howAreYou = ['comment ça va', 'tu vas bien', 'ça va', 'comment vas-tu'];
    const thanks = ['merci', 'merci beaucoup', 'thanks'];
    const goodbyes = ['à bientôt', 'à plus tard', 'bye', 'au revoir', 'adieu'];
    const helpRequests = ['est-ce que tu peux m\'aider', 'j\'ai une question', 'j\'ai besoin d\'aide', 'tu es là', 'réponds-moi stp'];
    const apologies = ['désolé', 'je me suis trompé', 'pardon'];
    const confusion = ['je ne comprends pas', 'peux-tu répéter', 'je n\'ai pas compris'];

    const lowerQuestionTrim = lowerQuestion.trim();

    // Salutations
    if (greetings.some(greeting => lowerQuestionTrim.includes(greeting))) {
      const responses = [
        'Bonjour ! Comment puis-je vous aider aujourd\'hui ?',
        'Salut ! Besoin d\'un coup de main pour votre location ?',
        'Bonjour ! Je suis là pour vous aider avec votre location de véhicule.',
        'Bonjour ! Que puis-je faire pour vous aujourd\'hui ?'
      ];
      return responses[Math.floor(Math.random() * responses.length)];
    }

    // Comment ça va
    if (howAreYou.some(phrase => lowerQuestionTrim.includes(phrase))) {
      const responses = [
        'Ça va très bien, merci ! Et vous ? Comment puis-je vous aider avec votre location ?',
        'Je vais très bien, merci ! Je suis là pour vous aider à trouver le véhicule idéal.',
        'Très bien, merci ! Que puis-je faire pour vous aujourd\'hui ?'
      ];
      return responses[Math.floor(Math.random() * responses.length)];
    }

    // Remerciements
    if (thanks.some(phrase => lowerQuestionTrim.includes(phrase))) {
      const responses = [
        'Je vous en prie ! N\'hésitez pas si vous avez d\'autres questions.',
        'De rien ! Je suis là pour vous aider.',
        'Avec plaisir ! N\'hésitez pas à me solliciter pour toute autre question.',
        'Merci à vous aussi ! N\'hésitez pas si vous avez besoin d\'autre chose.'
      ];
      return responses[Math.floor(Math.random() * responses.length)];
    }

    // Au revoir
    if (goodbyes.some(phrase => lowerQuestionTrim.includes(phrase))) {
      const responses = [
        'À très bientôt ! N\'hésitez pas à revenir si vous avez d\'autres questions.',
        'Au revoir ! Bonne journée et à bientôt !',
        'À bientôt ! N\'hésitez pas à me recontacter si nécessaire.',
        'Au revoir ! Prenez soin de vous et à bientôt !'
      ];
      return responses[Math.floor(Math.random() * responses.length)];
    }

    // Demandes d'aide
    if (helpRequests.some(phrase => lowerQuestionTrim.includes(phrase))) {
      const responses = [
        'Bien sûr, je suis là pour vous aider ! Posez-moi votre question.',
        'Je suis là pour vous aider avec votre location de véhicule. Que souhaitez-vous savoir ?',
        'Bien sûr, je suis à votre disposition. Que puis-je faire pour vous ?',
        'Je suis là pour vous guider. N\'hésitez pas à me poser votre question.'
      ];
      return responses[Math.floor(Math.random() * responses.length)];
    }

    // Excuses
    if (apologies.some(phrase => lowerQuestionTrim.includes(phrase))) {
      const responses = [
        'Pas de problème ! Comment puis-je vous aider ?',
        'Ne vous inquiétez pas, je suis là pour vous aider. Que souhaitez-vous savoir ?',
        'Aucun souci ! Je suis là pour vous guider. Que puis-je faire pour vous ?'
      ];
      return responses[Math.floor(Math.random() * responses.length)];
    }

    // Confusion
    if (confusion.some(phrase => lowerQuestionTrim.includes(phrase))) {
      const responses = [
        'Je vais reformuler. Que souhaitez-vous savoir exactement ?',
        'Pouvez-vous préciser votre demande ? Je suis là pour vous aider.',
        'Je vais essayer d\'être plus clair. Que puis-je faire pour vous ?',
        'Pouvez-vous me donner plus de détails sur ce que vous cherchez ?'
      ];
      return responses[Math.floor(Math.random() * responses.length)];
    }

    // 🔹 Intention 9 : Disponibilité des véhicules
    if (lowerQuestion.includes('disponible') || lowerQuestion.includes('libre') || lowerQuestion.includes('disponibilité')) {
      if (lowerQuestion.includes('demain') || lowerQuestion.includes('aujourd\'hui')) {
        return `Pour vérifier la disponibilité immédiate, je vous conseille de consulter notre site en temps réel ou de contacter notre service client. Les disponibilités changent rapidement.`;
      }
      if (lowerQuestion.includes('week-end') || lowerQuestion.includes('weekend')) {
        return `Les réservations pour le week-end sont très demandées. Je vous conseille de réserver au moins 48h à l'avance pour garantir la disponibilité.`;
      }
      if (lowerQuestion.includes('semaine prochaine')) {
        return `Oui, il est possible de réserver pour la semaine prochaine. Je vous conseille de faire votre réservation dès que possible pour avoir le plus de choix.`;
      }
      if (lowerQuestion.includes('jours fériés') || lowerQuestion.includes('férié')) {
        return `Les jours fériés sont des périodes très demandées. Je vous conseille de réserver au moins 2 semaines à l'avance pour garantir la disponibilité.`;
      }
      if (lowerQuestion.includes('7 places') || lowerQuestion.includes('sept places')) {
        const vehicles = await this.vehiculeRepository.find({
          where: { disponible: true },
          relations: ['marque', 'modele', 'categorie'],
        });
        const sevenSeaters = vehicles.filter(v => v.categorie?.nom.toLowerCase().includes('7 places') || v.categorie?.nom.toLowerCase().includes('minibus'));
        if (sevenSeaters.length > 0) {
          const vehicleList = sevenSeaters.slice(0, 3).map(v => 
            `${v.marque.nom} ${v.modele.nom} - ${v.tarifJournalier}€/jour`
          ).join('\n');
          return `Oui, nous avons des véhicules 7 places disponibles :\n${vehicleList}`;
        }
        return `Nous avons quelques véhicules 7 places dans notre flotte, mais ils sont très demandés. Je vous conseille de réserver à l'avance.`;
      }
      return `Pour vérifier la disponibilité exacte, je vous conseille de consulter notre site en temps réel ou de contacter notre service client. Les disponibilités varient selon les périodes.`;
    }

    // 🔹 Intention 10 : Assurance et sécurité
    if (lowerQuestion.includes('assurance') || lowerQuestion.includes('sécurité') || lowerQuestion.includes('franchise')) {
      if (lowerQuestion.includes('incluse') || lowerQuestion.includes('inclu')) {
        return `Oui, une assurance de base est incluse dans chaque location. Elle couvre les dommages causés au véhicule et la responsabilité civile.`;
      }
      if (lowerQuestion.includes('complémentaire') || lowerQuestion.includes('supplémentaire')) {
        return `Oui, nous proposons plusieurs options d'assurance complémentaire pour réduire la franchise et augmenter la couverture. Vous pouvez les choisir lors de la réservation.`;
      }
      if (lowerQuestion.includes('couvre') || lowerQuestion.includes('couvre')) {
        return `L'assurance de base couvre :
- Les dommages causés au véhicule
- La responsabilité civile
- Le vol
- L'assistance routière 24/7`;
      }
      if (lowerQuestion.includes('accident') || lowerQuestion.includes('sinistre')) {
        return `En cas d'accident, vous devrez payer la franchise si vous n'avez pas souscrit d'assurance complémentaire. La franchise varie selon le type de véhicule.`;
      }
      if (lowerQuestion.includes('franchise réduite') || lowerQuestion.includes('franchise zéro')) {
        return `Oui, nous proposons une option "franchise réduite" qui diminue significativement le montant de la franchise en cas de sinistre.`;
      }
      return `Une assurance de base est incluse dans chaque location. Vous pouvez ajouter des protections complémentaires pour réduire la franchise. Plus d'infos dans la section Assurance de notre site.`;
    }

    // 🔹 Intention 11 : Limite et politique de conduite
    if (lowerQuestion.includes('limite') || lowerQuestion.includes('kilométrage') || lowerQuestion.includes('conduire') || 
        lowerQuestion.includes('fumer') || lowerQuestion.includes('animal')) {
      if (lowerQuestion.includes('kilométrage') || lowerQuestion.includes('km')) {
        return `La plupart de nos locations incluent un kilométrage illimité. Certains véhicules de luxe peuvent avoir des limites spécifiques, indiquées lors de la réservation.`;
      }
      if (lowerQuestion.includes('pays') || lowerQuestion.includes('étranger')) {
        return `La conduite à l'étranger est possible dans les pays de l'UE. Pour les autres destinations, merci de nous contacter pour vérifier les conditions.`;
      }
      if (lowerQuestion.includes('conducteur') || lowerQuestion.includes('autre personne')) {
        return `Oui, vous pouvez déclarer un conducteur supplémentaire moyennant un supplément. Tous les conducteurs doivent être présents avec leurs documents lors de la remise du véhicule.`;
      }
      if (lowerQuestion.includes('fumer') || lowerQuestion.includes('cigarette')) {
        return `Fumer n'est pas autorisé dans nos véhicules. Des frais de nettoyage peuvent être appliqués en cas de non-respect de cette règle.`;
      }
      if (lowerQuestion.includes('animal') || lowerQuestion.includes('chien') || lowerQuestion.includes('chat')) {
        return `Les animaux sont acceptés uniquement dans des cages de transport appropriées. Merci de nous prévenir à l'avance pour que nous puissions préparer le véhicule.`;
      }
      return `Les locations incluent un kilométrage illimité. Il est possible de déclarer un conducteur supplémentaire. Fumer et transporter des animaux ne sont pas autorisés sans autorisation spéciale.`;
    }

    // 🔹 Intention 12 : Offres spéciales et réductions
    if (lowerQuestion.includes('promotion') || lowerQuestion.includes('réduction') || lowerQuestion.includes('offre') || 
        lowerQuestion.includes('étudiant') || lowerQuestion.includes('abonnement')) {
      if (lowerQuestion.includes('longue durée') || lowerQuestion.includes('long terme')) {
        return `Oui, nous proposons des tarifs dégressifs pour les locations de longue durée. Plus la durée est longue, plus le tarif journalier est avantageux.`;
      }
      if (lowerQuestion.includes('étudiant') || lowerQuestion.includes('jeune')) {
        return `Nous proposons des offres spéciales pour les étudiants. Présentez votre carte étudiant lors de la réservation pour bénéficier de réductions.`;
      }
      if (lowerQuestion.includes('abonnement') || lowerQuestion.includes('mensuel')) {
        return `Oui, nous proposons des formules d'abonnement mensuel avec des tarifs avantageux. Contactez notre service commercial pour plus d'informations.`;
      }
      return `Nous avons régulièrement des promotions. Les locations de longue durée bénéficient de tarifs dégressifs. Contactez-nous pour connaître les offres en cours.`;
    }

    // 🔹 Intention 13 : Problèmes techniques / bugs
    if (lowerQuestion.includes('ne fonctionne pas') || lowerQuestion.includes('erreur') || lowerQuestion.includes('bug') || 
        lowerQuestion.includes('plante') || lowerQuestion.includes('bloqué')) {
      const responses = [
        'Nous sommes désolés pour ce désagrément. Merci de réessayer dans quelques minutes. Si le problème persiste, contactez notre support technique.',
        'Je m\'excuse pour ce problème technique. Essayez de rafraîchir la page ou de vider le cache de votre navigateur. Si le problème persiste, notre équipe technique est là pour vous aider.',
        'Nous sommes au courant de ce problème et travaillons à sa résolution. En attendant, vous pouvez contacter notre service client pour finaliser votre réservation.'
      ];
      return responses[Math.floor(Math.random() * responses.length)];
    }

    // 🔹 Intention 14 : Requêtes spécifiques
    if (lowerQuestion.includes('rouge') || lowerQuestion.includes('couleur') || lowerQuestion.includes('siège bébé') || 
        lowerQuestion.includes('automatique') || lowerQuestion.includes('silencieux')) {
      if (lowerQuestion.includes('rouge') || lowerQuestion.includes('couleur')) {
        return `Nous proposons différents coloris selon les disponibilités. Vous pouvez indiquer votre préférence lors de la réservation, mais la couleur exacte ne peut pas être garantie.`;
      }
      if (lowerQuestion.includes('siège bébé') || lowerQuestion.includes('siège enfant')) {
        return `Oui, nous proposons des sièges bébé et enfant en option. Merci de les réserver à l'avance pour garantir leur disponibilité.`;
      }
      if (lowerQuestion.includes('automatique')) {
        const vehicles = await this.vehiculeRepository.find({
          where: { transmission: 'Automatique', disponible: true },
          relations: ['marque', 'modele'],
          order: { tarifJournalier: 'ASC' }
        });
        if (vehicles.length > 0) {
          const vehicleList = vehicles.slice(0, 3).map(v => 
            `${v.marque.nom} ${v.modele.nom} - ${v.tarifJournalier}€/jour`
          ).join('\n');
          return `Oui, nous avons des véhicules automatiques disponibles :\n${vehicleList}`;
        }
        return `Nous proposons des véhicules automatiques, mais ils sont très demandés. Je vous conseille de réserver à l'avance.`;
      }
      if (lowerQuestion.includes('silencieux') || lowerQuestion.includes('silencieuse')) {
        return `Nous proposons des véhicules électriques et hybrides qui sont particulièrement silencieux. Vous pouvez les filtrer dans notre moteur de recherche.`;
      }
      return `Vous pouvez indiquer vos préférences lors de la réservation. Nous ferons de notre mieux pour satisfaire votre demande selon la disponibilité.`;
    }

    // 📦 Options et services supplémentaires :
    if (lowerQuestion.includes('proposez-vous des sièges bébé') || lowerQuestion.includes('siège bébé') || lowerQuestion.includes('siège enfant')) {
      const babySeatOption = await this.optionRepository.findOne({ where: { nom: 'Siège bébé' } }); // Assuming an option named 'Siège bébé'
      const childSeatOption = await this.optionRepository.findOne({ where: { nom: 'Siège enfant' } }); // Assuming an option named 'Siège enfant'

      let response = [];
      if (babySeatOption) {
        response.push(`Oui, nous proposons le siège bébé en option pour ${babySeatOption.tarif}€/jour.`);
      }
      if (childSeatOption) {
        response.push(`Le siège enfant est également disponible pour ${childSeatOption.tarif}€/jour.`);
      }
      if (response.length > 0) {
        return response.join(' ') + ` Nous vous conseillons de les réserver à l\'avance pour garantir leur disponibilité.`;
      } else {
        return `Nous proposons des sièges bébé et enfant en option. Veuillez vérifier la disponibilité et les tarifs lors de la réservation.`;
      }
    }

    if (lowerQuestion.includes('ajouter un conducteur supplémentaire') || lowerQuestion.includes('conducteur additionnel')) {
      return `Oui, il est possible d\'ajouter un conducteur supplémentaire moyennant un supplément. Tous les conducteurs doivent être présents avec leurs documents (permis de conduire et pièce d\'identité) lors de la prise en charge du véhicule.`;
    }

    if (lowerQuestion.includes('rendre la voiture dans une autre ville') || lowerQuestion.includes('retour autre ville')) {
      return `Oui, le retour du véhicule dans une autre ville que celle de départ est possible, mais cela peut entraîner des frais supplémentaires (frais d\'abandon). Veuillez nous contacter pour connaître les conditions et tarifs spécifiques.`;
    }

    if (lowerQuestion.includes('service de livraison du véhicule') || lowerQuestion.includes('livraison de voiture')) {
      return `Oui, nous proposons un service de livraison du véhicule à l\'adresse de votre choix, ainsi qu\'un service de récupération. Ces services sont disponibles selon la zone géographique et peuvent entraîner des frais supplémentaires. Veuillez nous contacter pour plus d\'informations.`;
    }

    // 💬 Questions techniques ou de support :
    if (lowerQuestion.includes('problème avec le site') || lowerQuestion.includes('site ne fonctionne pas') || lowerQuestion.includes('erreur sur le site')) {
      return `Nous sommes désolés que vous rencontriez un problème. Veuillez essayer de rafraîchir la page, de vider le cache de votre navigateur, ou de réessayer ultérieurement. Si le problème persiste, n\'hésitez pas à contacter notre support technique via l\'option 'service client'.`;
    }

    if (lowerQuestion.includes('ne reçois pas l\'email de confirmation') || lowerQuestion.includes('pas d\'email de confirmation')) {
      return `Veuillez vérifier votre dossier de courriers indésirables (spam) ou le dossier promotionnel de votre boîte mail. Si l\'email n\'y est pas, il est possible qu\'il y ait eu une faute de frappe dans votre adresse e-mail lors de l\'inscription ou la réservation. Dans ce cas, contactez notre service client.`;
    }

    if (lowerQuestion.includes('paiement a échoué') || lowerQuestion.includes('paiement refusé') || lowerQuestion.includes('problème de paiement')) {
      return `Si votre paiement a échoué, veuillez vérifier les informations de votre carte bancaire (numéro, date d\'expiration, cryptogramme). Assurez-vous également que vous disposez de fonds suffisants. Vous pouvez essayer une autre carte ou contacter votre banque. Si le problème persiste, notre service client est là pour vous aider.`;
    }

    return null;
  }

  async processQuestion(question: string): Promise<string> {
    try {
      // Essayer d'abord de gérer les questions spécifiques
      const specificResponse = await this.handleSpecificQuestions(question);
      if (specificResponse) {
        return specificResponse;
      }

      // Si ce n'est pas une question spécifique, utiliser le processus normal
      const vehicles = await this.retrieveVehicles(question);
      const prompt = this.buildPrompt(question, vehicles);
      return await this.generateResponse(prompt);
    } catch (error) {
      console.error('Erreur lors du traitement de la question:', error);
      throw new Error('Une erreur est survenue lors du traitement de votre question.');
    }
  }
} 