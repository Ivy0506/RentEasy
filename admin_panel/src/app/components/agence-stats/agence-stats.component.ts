import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChartData, ChartOptions } from 'chart.js';
import { ChartjsComponent } from '@coreui/angular-chartjs';
import { CardComponent, CardHeaderComponent, CardBodyComponent } from '@coreui/angular';
import { AgenceService } from '../../services/agence.service';

@Component({
  selector: 'app-agence-stats',
  templateUrl: './agence-stats.component.html',
  styleUrls: ['./agence-stats.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ChartjsComponent,
    CardComponent,
    CardHeaderComponent,
    CardBodyComponent
  ]
})
export class AgenceStatsComponent implements OnInit {
  chartData: ChartData<'pie'> = {
    labels: ['Agences Actives', 'Agences Inactives'],
    datasets: [{
      data: [0, 0],
      backgroundColor: ['#4CAF50', '#F44336'],
      hoverBackgroundColor: ['#45a049', '#da190b']
    }]
  };

  chartOptions: ChartOptions = {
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

  totalAgencies: number = 0;
  activeAgencies: number = 0;
  inactiveAgencies: number = 0;

  constructor(private agenceService: AgenceService) {}

  ngOnInit(): void {
    this.loadAgencyStats();
  }

  loadAgencyStats(): void {
    this.agenceService.getAllAgencies().subscribe({
      next: (agencies) => {
        this.totalAgencies = agencies.length;
        this.activeAgencies = agencies.filter(agency => agency.actif).length;
        this.inactiveAgencies = this.totalAgencies - this.activeAgencies;

        this.chartData.datasets[0].data = [this.activeAgencies, this.inactiveAgencies];
      },
      error: (error) => {
        console.error('Error loading agency statistics:', error);
      }
    });
  }
} 