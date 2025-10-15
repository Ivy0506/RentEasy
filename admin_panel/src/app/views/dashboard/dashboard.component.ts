import { Component, OnInit, ViewChild, ElementRef, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/authService/auth.service';
import { RouterModule, Router } from '@angular/router';
import { StatisticsService } from '../../services/statistics.service';
import { DashboardStats, VehicleStats, RevenueStats } from '../../models/statistics';
import { Chart, registerables, ChartType, ChartData, ChartOptions } from 'chart.js';
import { ReservationService } from '../../services/reservation.service';
import { Subject, interval } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { ChartjsComponent } from '@coreui/angular-chartjs';
import { MatPaginatorModule } from '@angular/material/paginator';
import { PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';

// Register Chart.js components
Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ChartjsComponent,
    MatPaginatorModule,
    MatTooltipModule
  ],
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('monthlyRevenueChart') monthlyRevenueChart!: ElementRef;
  @ViewChild('reservationsChart') reservationsChart!: ElementRef;
  @ViewChild('categoryRevenueChart') categoryRevenueChart!: ElementRef;
  @ViewChild('dashboardContent') dashboardContent!: ElementRef;
  @ViewChild('dashboardToExport') dashboardToExport!: ElementRef;

  isSuperAdmin: boolean = false;
  isAdminAgence: boolean = false;
  userRole: string | null = null;
  dashboardStats: DashboardStats | null = null;
  vehicleStats: VehicleStats[] = [];
  revenueStats: RevenueStats | null = null;
  
  // Loading states
  loading = false;
  loadingStats = {
    dashboard: false,
    vehicles: false,
    revenue: false
  };
  
  error: string | null = null;
  private destroy$ = new Subject<void>();
  private charts: Record<string, Chart | null> = {
    monthlyRevenue: null,
    reservations: null,
    categoryRevenue: null
  };

  recentUpdates: string[] = [
    'Nouvelle réservation confirmée',
    'Véhicule ajouté : Toyota Corolla',
    'Client inscrit : John Doe'
  ];

  fastActions = [
    { label: 'Ajouter un véhicule', route: '/vehicules/new', class: 'btn-primary' },
    { label: 'Consulter les réservations', route: '/reservation', class: 'btn-success' },
    { label: 'Consulter les clients', route: '/client', class: 'btn-info' },
    { label: 'Exporter en PDF', action: 'exportPdf', class: 'btn-secondary' }
  ];

  // Super Admin Dashboard variables
  stats: any = null;
  today: Date = new Date();

  // Chart data
  topAgencesChartData: ChartData<'bar'> = { labels: [], datasets: [] };
  topAgencesChartType: ChartType = 'bar';
  topVehiculesChartData: ChartData<'bar'> = { labels: [], datasets: [] };
  topVehiculesChartType: ChartType = 'bar';
  revenueGroupedBarChartData: ChartData<'bar'> = { labels: [], datasets: [] };
  revenueGroupedBarChartType: ChartType = 'bar';
  revenueGroupedBarChartOptions: ChartOptions = { responsive: true };
  revenueGroupedBarMessage: string = '';
  agencesStatusBarChartData: ChartData<'bar'> = { labels: [], datasets: [] };
  agencesStatusBarChartType: ChartType = 'bar';
  agencesStatusBarChartOptions: ChartOptions = { responsive: true };
  alertesTypeBarChartData: ChartData<'bar'> = { labels: [], datasets: [] };
  alertesTypeBarChartOptions: ChartOptions = { responsive: true };
  alertesTypeBarChartType: ChartType = 'radar';
  alertesSummary: any[] = [];
  showAlertesModal = false;
  selectedAlertType: string = '';
  alertesOfType: any[] = [];
  recentComments: any[] = [];
  showCommentModal = false;
  selectedComment: any = null;
  recentReservations: any[] = [];

  // Pagination
  pageSize = 5;
  currentPage = 0;
  pageSizeOptions = [5, 10, 25];
  displayedComments: any[] = [];

  // Chart options for top vehicules (with tooltip callback)
  topVehiculesChartOptions = {
    plugins: {
      tooltip: {
        callbacks: {
          label: function(context: any) {
            const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0);
            const percentage = Math.round((context.raw / total) * 100);
            return `${context.label}: ${context.formattedValue} TND (${percentage}%)`;
          }
        }
      }
    }
  };

  // Add missing chart properties for super admin dashboard
  public monthlyRevenueLineChartData: any = { labels: [], datasets: [] };
  public monthlyRevenueLineChartType: ChartType = 'line';
  public monthlyRevenueLineChartOptions: any = { responsive: true };
  public monthlyRevenueMessage: string = '';

  public reservationsStatusChartData: any = { labels: ['En attente', 'En attente de paiement', 'Confirmées', 'Annulées', 'Terminées'], datasets: [{ data: [], backgroundColor: ['#FFD600', '#FF9800', '#43A047', '#E53935', '#7E57C2'] }] };
  public reservationsStatusChartType: ChartType = 'doughnut';
  public reservationsStatusChartOptions: any = { responsive: true };

  constructor(
    private authService: AuthService,
    private router: Router,
    private statisticsService: StatisticsService,
    private reservationService: ReservationService
  ) { }

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }

    this.userRole = this.authService.getRole();
    if (!this.userRole) {
      this.authService.logout();
      this.router.navigate(['/login']);
      return;
    }

    this.isSuperAdmin = this.authService.isSuperAdmin();
    this.isAdminAgence = this.authService.isAdminAgence();

    if (this.isSuperAdmin) {
      this.loadSuperAdminStats();
    } else if (this.isAdminAgence) {
      this.authService.getCurrentUser().subscribe(user => {
        console.log('Admin Agence user data:', user);
        let agenceId: string | undefined;

        // Prioritize direct agenceId property
        if ((user as any).agenceId) {
          agenceId = (user as any).agenceId;
        } else {
          // Fallback to agences or _agences array
          const agencesArray = user.agences || (user as any)._agences;
          if (agencesArray && Array.isArray(agencesArray) && agencesArray.length > 0 && agencesArray[0] && agencesArray[0].id) {
            agenceId = agencesArray[0].id;
          }
        }

        if (agenceId) {
          console.log('Calling loadAgencyStats with agenceId:', agenceId);
          console.log('Agence ID from AuthService.getAgenceId():', this.authService.getAgenceId());
          this.loadAgencyStats(agenceId);
        } else {
          console.error('Agency ID not found for admin agence user. User object is missing agenceId, or agences array is empty/malformed:', user);
          this.error = 'Impossible de charger le tableau de bord de l\'agence: ID de l\'agence introuvable.';
        }
      }, error => {
        console.error('Error fetching current user for Admin Agence:', error);
        this.error = 'Erreur lors du chargement des informations utilisateur.';
      });
    }

    this.loadRecentReservations();

    // Auto-refresh data every 5 minutes
    interval(5 * 60 * 1000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        if (this.isSuperAdmin) {
          this.loadSuperAdminStats();
        } else if (this.isAdminAgence) {
          this.authService.getCurrentUser().subscribe(user => {
            let agenceId: string | undefined;

            // Prioritize direct agenceId property
            if ((user as any).agenceId) {
              agenceId = (user as any).agenceId;
            } else {
              // Fallback to agences or _agences array
              const agencesArray = user.agences || (user as any)._agences;
              if (agencesArray && Array.isArray(agencesArray) && agencesArray.length > 0 && agencesArray[0] && agencesArray[0].id) {
                agenceId = agencesArray[0].id;
              }
            }
            if (agenceId) {
              console.log('Auto-refresh: Calling loadAgencyStats with agenceId:', agenceId);
              console.log('Auto-refresh: Agence ID from AuthService.getAgenceId():', this.authService.getAgenceId());
              this.loadAgencyStats(agenceId);
            } else {
              console.error('Agency ID not found for admin agence user during auto-refresh. User object is missing agenceId, or agences array is empty/malformed:', user);
            }
          }, error => {
            console.error('Error fetching current user for Admin Agence during auto-refresh:', error);
          });
        }
      });
  }

  ngAfterViewInit(): void {
    // Charts will be initialized after data is loaded
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    // Destroy all charts
    Object.values(this.charts).forEach(chart => {
      if (chart) {
        chart.destroy();
      }
    });
  }

  private loadStatistics(): void {
    this.loading = true;
    this.loadingStats.dashboard = true;
    this.loadingStats.vehicles = true;
    this.loadingStats.revenue = true;
    this.error = null;

    // Load dashboard statistics
    this.statisticsService.getDashboardStatistics().subscribe({
      next: (data) => {
        this.dashboardStats = data;
        this.loadingStats.dashboard = false;
        this.initializeCharts();
      },
      error: (err) => {
        this.error = 'Error loading dashboard statistics';
        this.loadingStats.dashboard = false;
        console.error('Dashboard stats error:', err);
      }
    });

    // Load vehicle statistics
    this.statisticsService.getVehicleStatistics().subscribe({
      next: (data) => {
        this.vehicleStats = data;
        this.loadingStats.vehicles = false;
      },
      error: (err) => {
        this.error = 'Error loading vehicle statistics';
        this.loadingStats.vehicles = false;
        console.error('Vehicle stats error:', err);
      }
    });

    // Load revenue statistics
    this.statisticsService.getRevenueStatistics().subscribe({
      next: (data) => {
        this.revenueStats = data;
        this.loadingStats.revenue = false;
        this.initializeCharts();
      },
      error: (err) => {
        this.error = 'Error loading revenue statistics';
        this.loadingStats.revenue = false;
        console.error('Revenue stats error:', err);
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

  private initializeCharts(): void {
    console.log('Initializing charts...');
    console.log('dashboardStats:', this.dashboardStats);
    console.log('revenueStats:', this.revenueStats);
    if (!this.dashboardStats) return;

    // Destroy existing charts before reinitializing
    Object.values(this.charts).forEach(chart => {
      if (chart) {
        chart.destroy();
      }
    });

    try {
      if (this.monthlyRevenueChart?.nativeElement) {
        this.initializeMonthlyRevenueChart();
      }
      if (this.reservationsChart?.nativeElement) {
        this.initializeReservationsChart();
      }
      if (this.categoryRevenueChart?.nativeElement) {
        this.initializeCategoryRevenueChart();
      }
    } catch (error) {
      console.error('Error initializing charts:', error);
      this.error = 'Error initializing charts';
    }
  }

  private initializeMonthlyRevenueChart(trackRender = false): void {
    if (!this.dashboardStats || !this.monthlyRevenueChart) return;
    try {
      let months: string[] = [];
      let values: number[] = [];
      if (this.isSuperAdmin && (this.dashboardStats as any)?.monthlyRevenue) {
        months = Object.keys((this.dashboardStats as any).monthlyRevenue);
        values = Object.values((this.dashboardStats as any).monthlyRevenue);
      } else if (this.revenueStats && this.revenueStats.monthlyRevenue && this.revenueStats.monthlyRevenue.data) {
        months = Object.keys(this.revenueStats.monthlyRevenue.data);
        values = Object.values(this.revenueStats.monthlyRevenue.data);
      }
      if (months.length === 0 || values.length === 0) {
        console.warn('Monthly revenue chart data is empty or invalid.', { months, values });
        return;
      }
      console.log('Monthly revenue chart data:', { months, values });
      const ctx = this.monthlyRevenueChart.nativeElement.getContext('2d');
      const chart = new Chart(ctx, {
        type: 'line',
        data: {
          labels: months,
          datasets: [{
            label: 'Revenus mensuels (TND)',
            data: values,
            borderColor: 'rgb(75, 192, 192)',
            tension: 0.1,
            fill: false
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            title: {
              display: true,
              text: 'Revenus mensuels (TND)'
            },
            tooltip: {
              callbacks: {
                label: function(context) {
                  return context.formattedValue + ' TND';
                }
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                callback: function(value) {
                  return value + ' TND';
                }
              }
            }
          },
        }
      });
      this.charts['monthlyRevenue'] = chart;
    } catch (error) {
      console.error('Error in monthly revenue chart:', error);
    }
  }

  private initializeReservationsChart(trackRender = false): void {
    if (!this.dashboardStats || !this.reservationsChart) return;
    try {
      let data: number[] = [];
      if (this.isSuperAdmin && (this.dashboardStats as any)?.reservationsStatus) {
        const rs = (this.dashboardStats as any).reservationsStatus;
        data = [
          rs.en_attente ?? 0,
          rs.pending_payment ?? 0,
          rs.approuvee ?? 0,
          rs.annulee ?? 0,
          rs.terminee ?? 0
        ];
      } else if (this.dashboardStats.reservations) {
        data = [
          this.dashboardStats.reservations.en_attente,
          this.dashboardStats.reservations.pending_payment,
          this.dashboardStats.reservations.approuvee,
          this.dashboardStats.reservations.annulee,
          this.dashboardStats.reservations.terminee
        ];
      }
      if (data.every(val => val === 0)) {
        console.warn('Reservations chart data is all zeros.', data);
        // Optionally, display a message to the user that there's no data
        // this.reservationsStatusChartData = { labels: [], datasets: [] }; // Clear chart
        return;
      }
      console.log('Reservations chart data:', data);
      const ctx = this.reservationsChart.nativeElement.getContext('2d');
      const chart = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: [
            'En attente',
            'En attente de paiement',
            'Confirmées',
            'Annulées',
            'Terminées'
          ],
          datasets: [{
            data,
            backgroundColor: [
              '#FFD600',
              '#FF9800',
              '#43A047',
              '#E53935',
              '#7E57C2'
            ]
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            title: {
              display: true,
              text: 'Statut des réservations'
            },
            tooltip: {
              callbacks: {
                label: function(context) {
                  const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0);
                  const percentage = Math.round((context.raw as number) / total * 100);
                  return `${context.label}: ${context.raw} (${percentage}%)`;
                }
              }
            }
          },
        }
      });
      this.charts['reservations'] = chart;
    } catch (error) {
      console.error('Error in reservations chart:', error);
    }
  }

  private initializeCategoryRevenueChart(trackRender = false): void {
    if (!this.categoryRevenueChart) return;
    try {
      let categories: string[] = [];
      let values: number[] = [];
      if (this.isSuperAdmin && (this.dashboardStats as any)?.revenueByCategory) {
        categories = Object.keys((this.dashboardStats as any).revenueByCategory);
        values = Object.values((this.dashboardStats as any).revenueByCategory);
      } else if (this.revenueStats && this.revenueStats.revenueByCategory && this.revenueStats.revenueByCategory.data) {
        categories = Object.keys(this.revenueStats.revenueByCategory.data);
        values = Object.values(this.revenueStats.revenueByCategory.data);
      }
      if (categories.length === 0 || values.length === 0) {
        return;
      }
      const ctx = this.categoryRevenueChart.nativeElement.getContext('2d');
      const chart = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: categories,
          datasets: [{
            label: 'Revenus par catégorie (TND)',
            data: values,
            backgroundColor: 'rgba(75, 192, 192, 0.6)',
            borderColor: 'rgb(75, 192, 192)',
            borderWidth: 1
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            title: {
              display: true,
              text: 'Revenus par catégorie'
            },
            tooltip: {
              callbacks: {
                label: function(context) {
                  return context.formattedValue + ' TND';
                }
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                callback: function(value) {
                  return value + ' TND';
                }
              }
            }
          },
        }
      });
      this.charts['categoryRevenue'] = chart;
    } catch (error) {
      console.error('Error in category revenue chart:', error);
    }
  }

  private loadRecentReservations(): void {
    const request = this.authService.isAdminAgence() 
      ? this.reservationService.getAgencyReservations()
      : this.reservationService.getAllReservations();

    request.subscribe({
      next: (response: any) => {
        // Adapter selon la structure de la réponse
        const reservations = response.data || response;
        // Filtrer pour n'avoir que les réservations approuvées/confirmées
        this.recentReservations = reservations.filter((res: any) => 
          res.statut === 'approuvee' || res.statut === 'confirmee');
        
        console.log('Réservations approuvées:', this.recentReservations);
      },
      error: (error) => {
        console.error('Erreur lors du chargement des réservations:', error);
      }
    });
  }

  // Calcule le total des réservations récentes
  calculateTotalReservations(): number {
    if (!this.recentReservations || this.recentReservations.length === 0) {
      return 0;
    }
    return this.recentReservations.reduce((sum, res) => sum + (res.prixTotal || 0), 0);
  }

  // Convertit les codes de statut en labels lisibles
  getStatusLabel(status: string): string {
    const statusMap: {[key: string]: string} = {
      'en_attente': 'En attente',
      'approuvee': 'Approuvée',
      'confirmee': 'Confirmée',
      'annulee': 'Annulée',
      'terminee': 'Terminée'
    };
    return statusMap[status] || status;
  }

  async exportToPDF(): Promise<void> {
    let content: HTMLElement | null = null;
    try {
      this.loading = true;
      content = this.dashboardToExport?.nativeElement as HTMLElement;
      if (!content) {
        throw new Error("Impossible de trouver le contenu à exporter (dashboardToExport)");
      }
      // Add loading indicator
      const loadingDiv = document.createElement('div');
      loadingDiv.className = 'export-loading';
      loadingDiv.innerHTML = '<div class="spinner"></div><p>Génération du PDF en cours...</p>';
      document.body.appendChild(loadingDiv);

      // Hide elements not meant for PDF
      content.classList.add('pdf-export-mode');
      // Wait for any animations to complete
      await new Promise(resolve => setTimeout(resolve, 500));

      try {
        // Create PDF with better quality settings
        const canvas = await html2canvas(content, {
          scale: 2,
          useCORS: true,
          logging: false,
          allowTaint: true,
          backgroundColor: '#ffffff',
          windowWidth: content.scrollWidth,
          windowHeight: content.scrollHeight
        });
        const imgData = canvas.toDataURL('image/jpeg', 1.0);
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const margin = 10;
        // Add title and metadata
        pdf.setFontSize(20);
        pdf.text('Tableau de Bord', pageWidth / 2, margin, { align: 'center' });
        pdf.setFontSize(12);
        const date = new Date().toLocaleDateString('fr-FR', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
        pdf.text(`Généré le ${date}`, pageWidth / 2, margin + 10, { align: 'center' });
        const role = this.isSuperAdmin ? 'Super Administrateur' : 'Administrateur Agence';
        pdf.text(`Rôle: ${role}`, pageWidth / 2, margin + 20, { align: 'center' });
        // Calculate dimensions
        const imgWidth = pageWidth - (2 * margin);
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        let heightLeft = imgHeight;
        let position = margin + 30; // Initial Y position after title and metadata
        let page = 1;

        // Add the first page
        pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
        heightLeft -= (pageHeight - position); // Reduce heightLeft by the content already added to the first page

        while (heightLeft > 0) {
          pdf.addPage();
          page++;
          // Calculate the Y position to draw the remaining content on the new page
          let imgX = margin;
          let imgY = margin - (imgHeight - heightLeft); // Adjust Y to show the remaining part of the image
          pdf.addImage(imgData, 'JPEG', imgX, imgY, imgWidth, imgHeight);
          heightLeft -= pageHeight; // Reduce heightLeft by the new page height
        }
        // Add page numbers
        for (let i = 1; i <= page; i++) {
          pdf.setPage(i);
          pdf.setFontSize(10);
          pdf.text(`Page ${i} sur ${page}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
        }
        // Save the PDF
        const fileName = `tableau_de_bord_${date.replace(/\s/g, '_')}.pdf`;
        pdf.save(fileName);
      } catch (error) {
        console.error('Error generating PDF:', error);
        throw new Error('Erreur lors de la génération du PDF');
      }
    } catch (error) {
      console.error('Error in PDF export:', error);
      let message = 'Erreur inconnue';
      if (typeof error === 'string') {
        message = error;
      } else if (error && typeof error === 'object' && 'message' in error) {
        message = (error as any).message;
      }
      this.error = 'Erreur lors de l\'export PDF: ' + message;
    } finally {
      const loadingDiv = document.querySelector('.export-loading');
      if (loadingDiv) {
        loadingDiv.remove();
      }
      if (content) {
        content.classList.remove('pdf-export-mode');
      }
      this.loading = false;
    }
  }

  // Handle fast action clicks
  handleFastAction(action: string | undefined): void {
    if (action === 'exportPdf') {
      this.exportToPDF();
    }
  }

  loadSuperAdminStats(): void {
    this.loading = true;
    this.statisticsService.getSuperAdminStats().subscribe(
      (data) => {
        this.stats = data;
        this.mapSuperAdminDashboardData();
      },
      (error) => {
        this.error = 'Erreur lors du chargement des statistiques super admin';
        this.loading = false;
      }
    );
  }

  mapSuperAdminDashboardData(): void {
    if (!this.stats) return;
    // Top Agences
    const topAgences = this.stats.topAgences?.slice(0, 5) || [];
    this.topAgencesChartData = {
      labels: topAgences.map((a: any) => a.nom),
      datasets: [{
        label: "Chiffre d'Affaires (TND)",
        data: topAgences.map((a: any) => a.chiffreAffaires) as number[],
        backgroundColor: '#42A5F5'
      }]
    };
    this.topAgencesChartType = 'bar';
    // Top Véhicules
    const topVehicules = this.stats.topVehicules?.slice(0, 5) || [];
    const doughnutColors = ['#66BB6A', '#42A5F5', '#FFA726', '#AB47BC', '#FF7043'];
    this.topVehiculesChartData = {
      labels: topVehicules.map((v: any) => `${v.marque} ${v.modele}`),
      datasets: [{
        label: 'Revenus (TND)',
        data: topVehicules.map((v: any) => v.revenus) as number[],
        backgroundColor: doughnutColors.slice(0, topVehicules.length)
      }]
    };
    this.topVehiculesChartType = 'doughnut';
    // Revenue Grouped Bar (Monthly Revenue by Category and Total)
    const monthlyRevenue = this.stats.monthlyRevenue || {};
    const revenueByCategory = this.stats.revenueByCategory || null;
    const months = Object.keys(monthlyRevenue);
    const totalValues = Object.values(monthlyRevenue) as number[];
    let datasets = [
      {
        label: 'Total',
        data: totalValues,
        backgroundColor: '#FFA726'
      }
    ];
    if (revenueByCategory) {
      Object.keys(revenueByCategory).forEach(cat => {
        datasets.push({
          label: cat,
          data: months.map(m => revenueByCategory[cat][m] || 0) as number[],
          backgroundColor: this.getRandomColor()
        });
      });
    }
    this.revenueGroupedBarChartData = {
      labels: months,
      datasets: datasets as any
    };
    this.revenueGroupedBarChartType = 'line';
    this.revenueGroupedBarChartOptions = { responsive: true };
    this.revenueGroupedBarMessage = months.length === 0 ? 'Pas de données de revenus mensuels.' : '';
    // Agences Status
    const systemStatus = this.stats.systemStatus || {};
    this.agencesStatusBarChartData = {
      labels: ['Agences Actives', 'Agences Inactives'],
      datasets: [{
        label: 'Nombre',
        data: [systemStatus.agencesActives || 0, systemStatus.agencesInactives || 0] as number[],
        backgroundColor: ['#43A047', '#E53935']
      }]
    };
    this.agencesStatusBarChartType = 'polarArea';
    this.agencesStatusBarChartOptions = { responsive: true };
    // Alertes by Type
    const alertes = this.stats.alertes || [];
    const alertesByType = alertes.reduce((acc: any, a: any) => {
      acc[a.type] = acc[a.type] || [];
      acc[a.type].push(a);
      return acc;
    }, {});
    this.alertesTypeBarChartData = {
      labels: Object.keys(alertesByType),
      datasets: [{
        label: 'Nombre',
        data: Object.values(alertesByType).map((arr: any) => arr.length) as number[],
        backgroundColor: '#AB47BC'
      }]
    };
    this.alertesTypeBarChartOptions = { responsive: true };
    this.alertesTypeBarChartType = 'radar';
    // Alertes Summary Table
    this.alertesSummary = Object.keys(alertesByType).map(type => {
      const arr = alertesByType[type];
      return {
        label: type,
        count: arr.length,
        lastDate: arr[arr.length - 1]?.date?.slice(0, 10) || ''
      };
    });
    // Recent Comments (type: COMMENTAIRE_CLIENT)
    this.recentComments = alertes
      .filter((a: any) => a.type === 'COMMENTAIRE_CLIENT')
      .map((a: any) => {
        const ratingMatch = a.message?.match(/\((\d)\/5\)/);
        const rating = ratingMatch ? ratingMatch[1] : '0';
        const cleanComment = a.message?.replace(/Nouveau commentaire client \(\d\/5\) pour ([^:]+):?\s*/, '');
        const vehicleInfo = a.message?.match(/pour ([^:]+):/);
        
        return {
          date: a.date?.slice(0, 10) || '',
          agency: a.agenceNom || 'Non spécifié',
          vehicle: vehicleInfo ? vehicleInfo[1] : 'Non spécifié',
          rating: rating,
          comment: cleanComment || a.message || 'Pas de commentaire'
        };
      });
    // Recent Reservations: Map to readable fields
    this.recentReservations = (this.stats.recentReservations || []).map((r: any) => ({
      date: r.dateDebut || r.date || '-',
      client: r.client || { name: r.clientName || '-', email: r.clientEmail || '-' },
      agence: r.agence || { nom: r.agenceNom || '-' },
      vehicule: r.vehicule || { marque: r.vehiculeMarque || '-', modele: r.vehiculeModele || '-' },
      statut: r.statut || '-',
      montant: r.prixTotal || r.montant || 0
    }));

    this.updateDisplayedComments();
    this.loading = false;

    // Initialize charts (call after data mapping)
    setTimeout(() => {
      this.initializeAllChartsWithTracking();
    });

    // Monthly Revenue Line Chart
    this.monthlyRevenueLineChartData = {
      labels: months,
      datasets: [{
        label: 'Revenus Mensuels',
        data: totalValues,
        borderColor: '#1976d2',
        backgroundColor: 'rgba(25, 118, 210, 0.1)',
        fill: true,
        tension: 0.3
      }]
    };
    this.monthlyRevenueLineChartType = 'line';
    this.monthlyRevenueLineChartOptions = { responsive: true };
    this.monthlyRevenueMessage = months.length === 0 ? 'Aucune donnée de revenus mensuels.' : '';

    // Reservations Status Chart
    const rs = this.stats.reservationsStatus || {};
    this.reservationsStatusChartData = {
      labels: ['En attente', 'En attente de paiement', 'Confirmées', 'Annulées', 'Terminées'],
      datasets: [{
        data: [rs.en_attente ?? 0, rs.pending_payment ?? 0, rs.approuvee ?? 0, rs.annulee ?? 0, rs.terminee ?? 0],
        backgroundColor: ['#FFD600', '#FF9800', '#43A047', '#E53935', '#7E57C2']
      }]
    };
    this.reservationsStatusChartType = 'doughnut';
    this.reservationsStatusChartOptions = { responsive: true };
  }

  initializeAllChartsWithTracking(): void {
    // Monthly Revenue Chart
    if (this.monthlyRevenueChart?.nativeElement) {
      this.initializeMonthlyRevenueChart(true);
    }
    // Reservations Chart
    if (this.reservationsChart?.nativeElement) {
      this.initializeReservationsChart(true);
    }
    // Category Revenue Chart
    if (this.categoryRevenueChart?.nativeElement) {
      this.initializeCategoryRevenueChart(true);
    }
  }

  getRandomColor(): string {
    // Generate a random pastel color
    const hue = Math.floor(Math.random() * 360);
    return `hsl(${hue}, 70%, 70%)`;
  }

  // Quick Actions
  addAgence() { /* Implement navigation or modal */ }
  viewAdmins() { /* Implement navigation or modal */ }
  manageUsers() { /* Implement navigation or modal */ }

  // Alertes Modal
  openAlertesModal(type: string) {
    this.selectedAlertType = type;
    this.alertesOfType = (this.stats.alertes || []).filter((a: any) => a.type === type);
    this.showAlertesModal = true;
  }
  closeAlertesModal() {
    this.showAlertesModal = false;
    this.selectedAlertType = '';
    this.alertesOfType = [];
  }

  // Comment Modal
  openCommentModal(comment: any) {
    this.selectedComment = comment;
    this.showCommentModal = true;
  }
  closeCommentModal() {
    this.showCommentModal = false;
    this.selectedComment = null;
  }

  loadAgencyStats(agenceId: string): void {
    console.log('Loading agency stats for agency ID:', agenceId);
    this.statisticsService.getDashboardStatistics(agenceId).subscribe(
      (data) => {
        console.log('Received dashboard stats for agency:', data);
        this.dashboardStats = data;
        // Fetch revenue stats for this agency
        this.statisticsService.getRevenueStatistics(agenceId).subscribe(
          (revenueData) => {
            console.log('Received revenue stats for agency:', revenueData);
            this.revenueStats = revenueData;
            this.initializeCharts();
          },
          (error) => {
            console.error('Error loading agency revenue stats:', error);
            this.error = "Erreur lors du chargement des revenus de l'agence";
            this.initializeCharts(); // Still try to show what you can
          }
        );
      },
      (error) => {
        console.error('Error loading agency dashboard stats:', error);
        this.error = "Erreur lors du chargement des statistiques de l'agence";
      }
    );
  }

  // Add computed properties for super admin globalStats
  get totalReservations(): number {
    if (this.isSuperAdmin && (this.dashboardStats as any)?.globalStats) {
      return (this.dashboardStats as any).globalStats.totalReservations ?? 0;
    }
    return this.dashboardStats?.reservations?.total ?? 0;
  }
  get revenusGlobaux(): number {
    if (this.isSuperAdmin && (this.dashboardStats as any)?.globalStats) {
      return (this.dashboardStats as any).globalStats.revenusGlobaux ?? 0;
    }
    // Sum up all monthly revenue values
    const monthlyData = this.revenueStats?.monthlyRevenue?.data;
    if (!monthlyData) return 0;
    return Object.values(monthlyData).reduce((sum, value) => sum + value, 0);
  }
  get totalAgences(): number {
    if (this.isSuperAdmin && (this.dashboardStats as any)?.globalStats) {
      return (this.dashboardStats as any).globalStats.totalAgences ?? 0;
    }
    return 0;
  }
  get totalClients(): number {
    if (this.isSuperAdmin && (this.dashboardStats as any)?.globalStats) {
      return (this.dashboardStats as any).globalStats.totalClients ?? 0;
    }
    return this.dashboardStats?.activeClients ?? 0;
  }

  // Add a getter for totalVehicules for ADMIN_AGENCE
  get totalVehicules(): number {
    // Assuming dashboardStats for ADMIN_AGENCE contains a property like vehicles.total or totalVehicles
    // Adjust the property access based on the actual structure of dashboardStats for admin agence
    return (this.dashboardStats as any)?.vehicles?.total ?? (this.dashboardStats as any)?.totalVehicles ?? 0;
  }

  handlePageEvent(event: PageEvent) {
    this.currentPage = event.pageIndex;
    this.pageSize = event.pageSize;
    this.updateDisplayedComments();
  }

  updateDisplayedComments() {
    const start = this.currentPage * this.pageSize;
    this.displayedComments = this.recentComments.slice(start, start + this.pageSize);
  }

  getVehiculeChartColor(i: number): string {
    const dataset = this.topVehiculesChartData.datasets[0];
    const colors = Array.isArray(dataset.backgroundColor) ? dataset.backgroundColor : [];
    return (colors && typeof colors[i] === 'string') ? colors[i] as string : '#ccc';
  }
}
