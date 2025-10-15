import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

interface FaqItem {
  question: string;
  answer: string;
  isOpen?: boolean;
  category?: string;
}

@Component({
  selector: 'app-faq',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './faq.component.html',
  styleUrls: ['./faq.component.css']
})
export class FaqComponent implements OnInit {
  // Catégories de FAQ
  categories = [
    { id: 'all', name: 'Toutes les questions' },
    { id: 'reservation', name: 'Réservation' },
    { id: 'vehicules', name: 'Véhicules' },
    { id: 'paiement', name: 'Paiement' },
    { id: 'assurance', name: 'Assurance' },
    { id: 'retour', name: 'Retour et annulation' }
  ];
  
  selectedCategory: string = 'all';
  searchTerm: string = '';
  faqs: FaqItem[] = [];
  filteredFaqs: FaqItem[] = [];

  constructor() { }

  ngOnInit(): void {
    // Initialiser les FAQs
    this.initFaqs();
    
    // Filtrer au début pour afficher toutes les questions
    this.filterFaqs();
    
    // Scroll to top when component initializes
    window.scrollTo(0, 0);
  }
  
  // Initialisation des questions/réponses
  initFaqs(): void {
    this.faqs = [
      {
        question: 'Quel âge minimum faut-il avoir pour louer un véhicule ?',
        answer: 'L\'âge minimum requis est de 21 ans avec un permis de conduire valide depuis au moins 2 ans. Pour certains véhicules premium ou de luxe, l\'âge minimum est de 25 ans avec 5 ans d\'expérience de conduite.',
        category: 'reservation'
      },
      {
        question: 'Quels documents dois-je fournir pour louer un véhicule ?',
        answer: 'Vous devez présenter une pièce d\'identité valide (passeport ou carte d\'identité), un permis de conduire valide, une carte de crédit au nom du conducteur principal pour la caution, et un justificatif de domicile de moins de 3 mois pour les résidents tunisiens.',
        category: 'reservation'
      },
      {
        question: 'Comment fonctionne la caution lors de la location ?',
        answer: 'Une caution (entre 500 et 2000 DT selon le type de véhicule) sera bloquée sur votre carte de crédit. Ce montant n\'est pas débité mais simplement réservé. Il est libéré dans un délai de 7 à 14 jours après le retour du véhicule en bon état, sous réserve qu\'aucun dommage n\'ait été constaté.',
        category: 'paiement'
      },
      {
        question: 'Quels moyens de paiement acceptez-vous ?',
        answer: 'Nous acceptons les cartes bancaires (Visa, Mastercard) et les paiements en espèces jusqu\'à 1000 DT. Notez que même en cas de paiement en espèces, une carte de crédit valide est nécessaire pour la caution.',
        category: 'paiement'
      },
      {
        question: 'Puis-je modifier ou annuler ma réservation ?',
        answer: 'Oui, vous pouvez modifier votre réservation sous réserve de disponibilité. Pour les annulations, notre politique prévoit un remboursement intégral pour les annulations effectuées plus de 7 jours avant la date de prise en charge, 70% entre 3 et 7 jours, 50% entre 48 heures et 3 jours, et aucun remboursement pour les annulations à moins de 48 heures.',
        category: 'retour'
      },
      {
        question: 'Que se passe-t-il si je retourne le véhicule en retard ?',
        answer: 'Tout retard de plus de 30 minutes entraînera la facturation d\'une journée supplémentaire. Si vous prévoyez de prolonger votre location, veuillez nous contacter au moins 24 heures avant la fin prévue de votre contrat.',
        category: 'retour'
      },
      {
        question: 'Que couvre l\'assurance incluse dans la location ?',
        answer: 'L\'assurance de base incluse couvre la responsabilité civile ainsi que le vol et les dommages avec franchise. La franchise varie de 500 à 2000 DT selon la catégorie du véhicule. L\'assistance routière 24/7 est également incluse en cas de panne ou d\'accident.',
        category: 'assurance'
      },
      {
        question: 'Puis-je réduire ou supprimer la franchise d\'assurance ?',
        answer: 'Oui, nous proposons l\'option "Super CDW" qui permet de réduire ou supprimer la franchise en cas de dommage. Cette option est disponible moyennant un supplément journalier variant selon le type de véhicule.',
        category: 'assurance'
      },
      {
        question: 'Puis-je ajouter un conducteur supplémentaire ?',
        answer: 'Oui, vous pouvez ajouter un ou plusieurs conducteurs supplémentaires moyennant des frais additionnels. Chaque conducteur supplémentaire doit répondre aux mêmes critères d\'éligibilité que le conducteur principal et présenter les mêmes documents.',
        category: 'reservation'
      },
      {
        question: 'Le plein d\'essence est-il inclus ?',
        answer: 'Non, les véhicules sont généralement fournis avec un plein d\'essence et doivent être retournés avec le même niveau de carburant. Dans le cas contraire, des frais de carburant vous seront facturés au prix du marché majoré de frais de service.',
        category: 'vehicules'
      },
      {
        question: 'Puis-je louer un véhicule pour une autre personne ?',
        answer: 'La personne qui effectue la réservation doit être le conducteur principal et doit être présente lors de la prise en charge du véhicule avec sa carte de crédit pour la caution. Elle ne peut pas louer un véhicule pour une personne absente lors de la prise en charge.',
        category: 'reservation'
      },
      {
        question: 'Y a-t-il une limite de kilométrage ?',
        answer: 'Cela dépend de la formule choisie. Nous proposons des formules avec kilométrage illimité et des formules avec kilométrage limité à prix réduit. Tout dépassement du kilométrage contractuel sera facturé selon le tarif en vigueur.',
        category: 'vehicules'
      },
      {
        question: 'Puis-je voyager à l\'étranger avec le véhicule loué ?',
        answer: 'Non, il est strictement interdit de sortir du territoire tunisien avec nos véhicules sans autorisation écrite préalable. Certaines régions frontalières peuvent nécessiter une autorisation spécifique, veuillez nous consulter avant votre départ.',
        category: 'vehicules'
      },
      {
        question: 'Que faire en cas d\'accident ou de panne ?',
        answer: 'En cas d\'accident, contactez immédiatement les autorités pour établir un constat et informez notre service d\'assistance au numéro indiqué sur votre contrat. En cas de panne, appelez notre service d\'assistance 24/7 qui organisera le dépannage et, si nécessaire, la mise à disposition d\'un véhicule de remplacement.',
        category: 'assurance'
      },
      {
        question: 'Puis-je réserver un siège auto pour enfant ?',
        answer: 'Oui, nous proposons des sièges auto pour enfants de différentes catégories d\'âge moyennant un supplément journalier. Il est recommandé de les réserver à l\'avance pour garantir leur disponibilité.',
        category: 'vehicules'
      }
    ];
  }
  
  // Filtrer les FAQs par catégorie et recherche
  filterFaqs(): void {
    this.filteredFaqs = this.faqs.filter(faq => {
      // Filtrer par catégorie
      const categoryMatch = this.selectedCategory === 'all' || faq.category === this.selectedCategory;
      
      // Filtrer par terme de recherche
      const searchMatch = !this.searchTerm || 
        faq.question.toLowerCase().includes(this.searchTerm.toLowerCase()) || 
        faq.answer.toLowerCase().includes(this.searchTerm.toLowerCase());
      
      return categoryMatch && searchMatch;
    });
  }
  
  // Changer de catégorie
  changeCategory(categoryId: string): void {
    this.selectedCategory = categoryId;
    this.filterFaqs();
  }
  
  // Recherche
  search(term: string): void {
    this.searchTerm = term;
    this.filterFaqs();
  }
  
  // Toggle question ouverte/fermée
  toggleQuestion(faq: FaqItem): void {
    faq.isOpen = !faq.isOpen;
  }

  // Helper method to get category name by id
  getCategoryName(categoryId: string | undefined): string {
    if (!categoryId) return 'Non catégorisé';
    const category = this.categories.find(c => c.id === categoryId);
    return category ? category.name : 'Non catégorisé';
  }
}
