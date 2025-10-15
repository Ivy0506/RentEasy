import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { StatisticsService } from '../../services/statistics.service';
import { ChartConfiguration, ChartType, ChartOptions } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import * as html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Chart } from 'chart.js';
import { DefaultHeaderComponent } from '../../layout/default-layout/default-header/default-header.component';
import { NotificationService } from '../../services/notification.service';
import { AgenceService } from '../../services/agence.service';
import { CardComponent, CardHeaderComponent, CardBodyComponent } from '@coreui/angular';

@Component({
  selector: 'app-super-admin-dashboard',
  templateUrl: './super-admin-dashboard.component.html',
  styleUrls: ['./super-admin-dashboard.component.scss'],
  standalone: true,
  imports: [CommonModule, BaseChartDirective, CardComponent, CardHeaderComponent, CardBodyComponent]
})
export class SuperAdminDashboardComponent implements OnInit {
  @ViewChild('dashboardToExport', { static: false }) dashboardToExport!: ElementRef;
  @ViewChild('testExport', { static: false }) testExport!: ElementRef;

  today: Date = new Date();
  stats: any = null;
  loading = true;
  error: string | null = null;

  // Chart configs
  public topAgencesChartData: ChartConfiguration<'bar'>['data'] = { labels: [], datasets: [{ data: [], label: "Chiffre d'Affaires (TND)", backgroundColor: '#3f51b5' }] };
  public topAgencesChartType: 'bar' = 'bar';

  public topVehiculesChartData: ChartConfiguration<'bar'>['data'] = {
    labels: [],
    datasets: [{
      data: [],
      label: 'Revenus (TND)',
      backgroundColor: '#4caf50'
    }]
  };
  public topVehiculesChartType: 'bar' = 'bar';
  public topVehiculesChartOptions: ChartOptions<'bar'> = {
    responsive: true,
    plugins: {
      legend: { display: false },
      title: { display: false }
    },
    scales: {
      y: { beginAtZero: true }
    }
  };

  public agencesStatusBarChartData: ChartConfiguration<'bar'>['data'] = {
    labels: ['Disponibles', 'En location'],
    datasets: [{
      data: [],
      label: 'Véhicules',
      backgroundColor: ['#4caf50', '#f44336']
    }]
  };
  public agencesStatusBarChartType: 'bar' = 'bar';
  public agencesStatusBarChartOptions: ChartOptions<'bar'> = {
    responsive: true,
    plugins: {
      legend: { display: false },
      title: { display: false }
    },
    scales: {
      y: { beginAtZero: true }
    }
  };

  public monthlyRevenueLineChartData: ChartConfiguration<'line'>['data'] = {
    labels: [],
    datasets: [{
      data: [],
      label: 'Réservations',
      borderColor: '#3f51b5',
      backgroundColor: 'rgba(63,81,181,0.1)',
      fill: true,
      tension: 0.4
    }]
  };
  public monthlyRevenueLineChartType: 'line' = 'line';
  public monthlyRevenueLineChartOptions: ChartOptions<'line'> = {
    responsive: true,
    plugins: {
      legend: { display: false },
      title: { display: false }
    },
    scales: {
      y: { beginAtZero: true }
    }
  };
  public monthlyRevenueMessage: string | null = null;

  public alertesTypeBarChartData: ChartConfiguration<'bar'>['data'] = { labels: ['Faible réservation', 'Véhicule indispo', 'Commentaire client'], datasets: [{ data: [0, 0, 0], label: "Nombre d'alertes", backgroundColor: ['#ff9800', '#f44336', '#2196f3'] }] };
  public alertesTypeBarChartOptions: ChartOptions<'bar'> = { responsive: true, plugins: { legend: { display: false }, title: { display: false } }, scales: { y: { beginAtZero: true } } };
  public alertesSummary: { label: string, count: number, lastDate: string }[] = [ { label: 'Faible réservation', count: 0, lastDate: '-' }, { label: 'Véhicule indispo', count: 0, lastDate: '-' }, { label: 'Commentaire client', count: 0, lastDate: '-' } ];

  showAlertesModal = false;
  selectedAlertType: string | null = null;
  alertesOfType: any[] = [];
  allAlertes: any[] = [];

  recentComments: any[] = [];
  recentReservations: any[] = [];

  public revenueGroupedBarChartData: ChartConfiguration<'bar'>['data'] = {
    labels: [],
    datasets: [{
      data: [],
      label: 'Revenus par Catégorie',
      backgroundColor: '#3f51b5'
    }]
  };
  public revenueGroupedBarChartType: 'bar' = 'bar';
  public revenueGroupedBarChartOptions: ChartOptions<'bar'> = {
    responsive: true,
    plugins: {
      legend: { display: false },
      title: { display: false }
    },
    scales: {
      y: { beginAtZero: true }
    }
  };
  public revenueGroupedBarMessage: string | null = null;

  // Agency Status Chart
  public agenceStatusPieChartData: ChartConfiguration<'pie'>['data'] = {
    labels: ['Agences Actives', 'Agences Inactives'],
    datasets: [{
      data: [0, 0],
      backgroundColor: ['#4CAF50', '#F44336'],
      hoverBackgroundColor: ['#45a049', '#da190b']
    }]
  };
  public agenceStatusPieChartType: 'pie' = 'pie';
  public agenceStatusPieChartOptions: ChartOptions<'pie'> = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Statut des Agences'
      }
    }
  };

  activeAgenciesList: any[] = [];
  inactiveAgenciesList: any[] = [];

  constructor(private statisticsService: StatisticsService, private router: Router, private notificationService: NotificationService, private agenceService: AgenceService) {}

  ngOnInit(): void {
    this.loadStats();
    this.loadRevenueStats();
    this.loadAgenciesList();
  }

  loadStats(): void {
    this.loading = true;
    this.error = null;
    this.statisticsService.getSuperAdminStats().subscribe({
      next: (data) => {
        this.stats = data;
        this.updateCharts();
        console.log('SuperAdmin stats loaded:', data);
        // Top Agences
        this.topAgencesChartData.labels = data.topAgences.map((a: any) => a.nom);
        this.topAgencesChartData.datasets[0].data = data.topAgences.map((a: any) => a.chiffreAffaires);
        // Recent client comments
        this.recentComments = data.alertes?.filter((a: any) => a.type === 'COMMENTAIRE_CLIENT').sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5).map((a: any) => {
          let vehicle = '';
          let rating = '';
          let comment = a.message;
          const match = a.message.match(/\((\d+)\/(\d+)\) pour (.+)$/i);
          if (match) {
            rating = match[1] + '/' + match[2];
            vehicle = match[3];
            comment = a.message.split(') ')[0] + ')';
          }
          return { agency: a.agenceNom, vehicle, date: a.date.slice(0, 10), rating, comment };
        });
        this.allAlertes = data.alertes || [];
        // Recent reservations (mock)
        this.recentReservations = [
          { date: '2025-05-20', client: 'John Doe', agence: 'agence sousse', vehicule: 'Fiat 500', statut: 'terminée', montant: 500 },
          { date: '2025-05-19', client: 'Jane Smith', agence: 'agence sousse', vehicule: 'Ford TRANSIT VAN', statut: 'en_attente', montant: 1000 }
        ];
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Erreur lors du chargement des statistiques';
        this.loading = false;
      }
    });
  }

  loadRevenueStats(): void {
    this.statisticsService.getRevenueStatistics().subscribe({
      next: (data) => {
        // Grouped bar chart: categories + total
        const byCat = data.revenueByCategory?.data || {};
        const total = data.totalRevenue || 0;
        const labels = [...Object.keys(byCat), 'Total'];
        const values = [...Object.values(byCat), total];
        this.revenueGroupedBarChartData.labels = labels;
        this.revenueGroupedBarChartData.datasets[0].data = values;
        this.revenueGroupedBarMessage = values.every(v => v === 0)
          ? 'Aucune donnée de revenus.'
          : null;
      },
      error: () => {
        this.revenueGroupedBarMessage = 'Erreur lors du chargement des revenus.';
      }
    });
  }

  loadAgenciesList(): void {
    this.agenceService.getAllAgencies().subscribe({
      next: (agencies) => {
        this.activeAgenciesList = agencies.filter(agency => agency.actif);
        this.inactiveAgenciesList = agencies.filter(agency => !agency.actif);
        console.log('Agencies list loaded: Active-', this.activeAgenciesList.length, ', Inactive-', this.inactiveAgenciesList.length);

        // Update Agency Status Chart data here, after lists are populated
        this.agenceStatusPieChartData.datasets[0].data = [
          this.activeAgenciesList.length || 0,
          this.inactiveAgenciesList.length || 0
        ];
        // Force chart refresh (optional, but good practice)
        this.agenceStatusPieChartData = { ...this.agenceStatusPieChartData };

      },
      error: (error) => {
        console.error('Error loading agencies list:', error);
      }
    });
  }

  updateCharts(): void {
    if (!this.stats) return;

    // Update Top Vehicles Chart
    const topVehicules = this.stats.topVehicules?.slice(0, 5) || [];
    this.topVehiculesChartData.labels = topVehicules.map((v: any) => `${v.marque} ${v.modele}`);
    this.topVehiculesChartData.datasets[0].data = topVehicules.map((v: any) => v.revenus);

    // Update Booking Trends Chart
    const bookingTrends = this.stats.bookingTrends || [];
    this.monthlyRevenueLineChartData.labels = bookingTrends.map((t: any) => t.period);
    this.monthlyRevenueLineChartData.datasets[0].data = bookingTrends.map((t: any) => t.count);

    // Update Vehicle Availability Chart
    this.agencesStatusBarChartData.datasets[0].data = [
      this.stats.vehicleStatusBreakdown?.available || 0,
      this.stats.vehicleStatusBreakdown?.rented || 0
    ];

    // Update Revenue by Category Chart
    const byCategory = this.stats.revenueBreakdown?.byCategory || {};
    this.revenueGroupedBarChartData.labels = Object.keys(byCategory);
    this.revenueGroupedBarChartData.datasets[0].data = Object.values(byCategory);
    this.revenueGroupedBarChartData = { ...this.revenueGroupedBarChartData };

    // The Agency Status Chart data update has been moved to loadAgenciesList()

    // Force chart refresh for other charts
    this.topVehiculesChartData = { ...this.topVehiculesChartData };
    this.monthlyRevenueLineChartData = { ...this.monthlyRevenueLineChartData };
    this.agencesStatusBarChartData = { ...this.agencesStatusBarChartData };
  }

  getActivityIcon(title: string): string {
    const icons: { [key: string]: string } = {
      'Nouveau véhicule ajouté': 'directions_car',
      'Nouveau client': 'person_add',
      'Nouvelle réservation': 'event_note',
      'Réservation annulée': 'event_busy',
      'Paiement reçu': 'payments',
      'Commentaire ajouté': 'comment'
    };
    return icons[title] || 'info';
  }

  getAlertIcon(type: string): string {
    const icons: { [key: string]: string } = {
      'FAIBLE_RESERVATION': 'warning',
      'VEHICULE_INDISPO': 'error',
      'COMMENTAIRE_CLIENT': 'comment'
    };
    return icons[type] || 'info';
  }

  exportToPDF() {
    const DATA = this.dashboardToExport.nativeElement;
    // Step 1: Find all Chart.js canvases inside DATA
    const canvases = DATA.querySelectorAll('canvas');
    const canvasImagePairs: {canvas: HTMLCanvasElement, img: HTMLImageElement}[] = [];
    // Step 2: Replace each canvas with an image
    canvases.forEach((canvas: any) => {
      try {
        // Chart.js instance
        const chart = Chart.getChart(canvas as HTMLCanvasElement);
        if (chart) {
          const img = document.createElement('img');
          img.src = chart.toBase64Image();
          img.style.width = canvas.style.width;
          img.style.height = canvas.style.height;
          img.width = canvas.width;
          img.height = canvas.height;
          canvas.parentNode.insertBefore(img, canvas);
          canvas.style.display = 'none';
          canvasImagePairs.push({canvas, img});
        }
      } catch (e) {
        // fallback: skip if not a Chart.js canvas
      }
    });
    // Step 3: Wait a tick, then export
    setTimeout(() => {
      html2canvas.default(DATA, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
        onclone: (clonedDoc) => {
          const elements = clonedDoc.querySelectorAll('.no-print');
          elements.forEach(el => (el as HTMLElement).style.display = 'none');
        }
      }).then(canvas => {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save('dashboard.pdf');
        document.body.appendChild(canvas); // This will show what html2canvas actually captured
        // Step 4: Restore canvases
        canvasImagePairs.forEach(({canvas, img}) => {
          if (img.parentNode) img.parentNode.removeChild(img);
          canvas.style.display = '';
        });
      });
    }, 500); // short delay to ensure images are rendered
  }

  exportTestDiv() {
    const DATA = this.testExport.nativeElement;
    html2canvas.default(DATA, { scale: 2 }).then(canvas => {
      document.body.appendChild(canvas);
    });
  }

  addAgence() { this.router.navigate(['/agence/new']); }
  viewAdmins() { this.router.navigate(['/admins']); }
  manageUsers() { this.router.navigate(['/profile']); }

  openAlertesModal(type: string) {
    this.selectedAlertType = type;
    const typeKeyMap: any = {
      'Faible réservation': 'FAIBLE_RESERVATION',
      'Véhicule indispo': 'VEHICULE_INDISPO',
      'Commentaire client': 'COMMENTAIRE_CLIENT'
    };
    const key = typeKeyMap[type] || type;
    this.alertesOfType = this.allAlertes.filter((a: any) => a.type === key);
    this.showAlertesModal = true;
  }
  closeAlertesModal() {
    this.showAlertesModal = false;
    this.selectedAlertType = null;
    this.alertesOfType = [];
  }
} 