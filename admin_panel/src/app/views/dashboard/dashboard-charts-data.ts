import { Injectable } from '@angular/core';
import { 
  ChartData, 
  ChartDataset, 
  ChartOptions, 
  ChartType, 
  PluginOptionsByType, 
  ScaleOptions, 
  TooltipLabelStyle
} from 'chart.js';
import { getStyle } from '@coreui/utils';

// Custom DeepPartial type that properly handles functions
type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends (...args: any[]) => any 
    ? T[P]  // Keep functions as-is (don't make them partial)
    : T[P] extends object 
      ? DeepPartial<T[P]> 
      : T[P];
};

export interface IChartProps {
  data?: ChartData;
  labels?: string[];
  options?: ChartOptions;
  colors?: any;
  type: ChartType;
  legend?: any;
  [propName: string]: any;
}

@Injectable({
  providedIn: 'any'
})
export class DashboardChartsData {
  constructor() {
    this.initMainChart();
  }

  public mainChart: IChartProps = { type: 'line' };

  public random(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1) + min);
  }

  initMainChart(period: string = 'Month'): void {
    const brandSuccess = getStyle('--cui-success') ?? '#4dbd74';
    const brandInfo = getStyle('--cui-info') ?? '#20a8d8';
    const brandInfoBg = `rgba(${getStyle('--cui-info-rgb')}, .1)`;
    const brandDanger = getStyle('--cui-danger') ?? '#f86c6b';

    // mainChart
    this.mainChart['elements'] = period === 'Month' ? 12 : 27;
    this.mainChart['Data1'] = [];
    this.mainChart['Data2'] = [];
    this.mainChart['Data3'] = [];

    // generate random values for mainChart
    for (let i = 0; i <= this.mainChart['elements']; i++) {
      this.mainChart['Data1'].push(this.random(50, 240));
      this.mainChart['Data2'].push(this.random(20, 160));
      this.mainChart['Data3'].push(65);
    }

    const labels = period === 'Month' 
      ? [
          'January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December'
        ]
      : [
          'Monday', 'Tuesday', 'Wednesday', 'Thursday',
          'Friday', 'Saturday', 'Sunday'
        ].concat(...Array(3).fill([
          'Monday', 'Tuesday', 'Wednesday', 'Thursday',
          'Friday', 'Saturday', 'Sunday'
        ]));

    const colors = [
      {
        backgroundColor: brandInfoBg,
        borderColor: brandInfo,
        pointHoverBackgroundColor: brandInfo,
        borderWidth: 2,
        fill: true
      },
      {
        backgroundColor: 'transparent',
        borderColor: brandSuccess,
        pointHoverBackgroundColor: '#fff'
      },
      {
        backgroundColor: 'transparent',
        borderColor: brandDanger,
        pointHoverBackgroundColor: brandDanger,
        borderWidth: 1,
        borderDash: [8, 5]
      }
    ];

    const datasets: ChartDataset[] = [
      {
        data: this.mainChart['Data1'],
        label: 'Current',
        ...colors[0]
      },
      {
        data: this.mainChart['Data2'],
        label: 'Previous',
        ...colors[1]
      },
      {
        data: this.mainChart['Data3'],
        label: 'BEP',
        ...colors[2]
      }
    ];

    const options: ChartOptions<'line'> = {
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            labelColor: (context) => ({
              backgroundColor: context.dataset.borderColor
            } as TooltipLabelStyle)
          }
        }
      },
      scales: this.getScales(),
      elements: {
        line: {
          tension: 0.4
        },
        point: {
          radius: 0,
          hitRadius: 10,
          hoverRadius: 4,
          hoverBorderWidth: 3
        }
      }
    };

    this.mainChart = {
      ...this.mainChart,
      type: 'line',
      options,
      data: {
        datasets,
        labels
      }
    };
  }

  public getScales(): { 
    x: { 
      type: 'category';
      grid: { 
        color: string | undefined; 
        drawOnChartArea: boolean; 
      }; 
      ticks: { 
        color: string | undefined; 
      }; 
    }; 
    y: { 
      type: 'linear';
      border: { 
        color: string | undefined; 
        display: boolean;
      }; 
      grid: { 
        color: string | undefined; 
      }; 
      beginAtZero: boolean; 
      ticks: { 
        color: string | undefined; 
        maxTicksLimit: number; 
        stepSize: number; 
      }; 
    } 
  } {
    const colorBorderTranslucent = getStyle('--cui-border-color-translucent');
    const colorBody = getStyle('--cui-body-color');

    return {
      x: {
        type: 'category',
        grid: {
          color: colorBorderTranslucent,
          drawOnChartArea: false
        },
        ticks: {
          color: colorBody
        }
      },
      y: {
        type: 'linear',
        border: {
          color: colorBorderTranslucent,
          display: false
        },
        grid: {
          color: colorBorderTranslucent
        },
        beginAtZero: true,
        ticks: {
          color: colorBody,
          maxTicksLimit: 5,
          stepSize: Math.ceil(250 / 5)
        }
      }
    };
  }
}