import { Component, OnInit, Renderer2, ViewChild, AfterViewInit, ElementRef, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { IconDirective } from '@coreui/icons-angular';
import {
  ContainerComponent,
  SidebarBrandComponent,
  SidebarComponent,
  SidebarHeaderComponent,
  SidebarNavComponent,
  SidebarToggleDirective,
  ShadowOnScrollDirective
} from '@coreui/angular';

import { DefaultFooterComponent, DefaultHeaderComponent } from './';
import { getNavItems } from './_nav';
import { AuthService } from '../../services/authService/auth.service';
import { CommonModule } from '@angular/common';
import { IconSetService } from '@coreui/icons-angular';
import { freeSet } from '@coreui/icons';

@Component({
  selector: 'app-dashboard',
  templateUrl: './default-layout.component.html',
  styleUrls: ['./default-layout.component.scss'],
  standalone: true,
  providers: [AuthService],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [
    SidebarComponent,
    SidebarHeaderComponent,
    SidebarBrandComponent,
    SidebarNavComponent,
    SidebarToggleDirective,
    ContainerComponent,
    DefaultFooterComponent,
    DefaultHeaderComponent,
    IconDirective,
    RouterOutlet,
    RouterLink,
    ShadowOnScrollDirective,
    CommonModule
  ]
})
export class DefaultLayoutComponent implements OnInit, AfterViewInit {
  @ViewChild('sidebar1') sidebar!: ElementRef;

  public navItems: any[] = [];
  public userRole: string | null = null;
  public isSuperAdmin: boolean = false;
  public isAdminAgence: boolean = false;
  public sidebarUnfoldable: boolean = false;
  public sidebarVisible: boolean = true;

  constructor(
    private authService: AuthService,
    private renderer: Renderer2,
    private iconSetService: IconSetService
  ) {
    this.iconSetService.icons = freeSet;
  }

  ngOnInit(): void {
    // Get user role from local storage or auth service
    this.userRole = this.authService.getRole();
    console.log('DefaultLayout - User role:', this.userRole);

    // Set flags for different roles
    this.isSuperAdmin = this.authService.isSuperAdmin();
    this.isAdminAgence = this.authService.isAdminAgence();

    console.log('Is Super Admin:', this.isSuperAdmin);
    console.log('Is Admin Agence:', this.isAdminAgence);

    // Set navigation items based on user role
    this.navItems = getNavItems(this.userRole);
  }

  ngAfterViewInit(): void {
    // Force the visibility of all nav titles in the sidebar
    setTimeout(() => {
      this.fixSidebarStyles();
    }, 100);
  }

  /**
   * Apply direct DOM fixes to sidebar elements to ensure visibility
   */
  fixSidebarStyles(): void {
    // Run multiple times with increasing delays to ensure styles are applied after Angular rendering
    this.applyFixedStyles();
    setTimeout(() => this.applyFixedStyles(), 100);
    setTimeout(() => this.applyFixedStyles(), 500);
    setTimeout(() => this.applyFixedStyles(), 1000);
  }

  /**
   * Apply fixed styles to sidebar elements
   */
  private applyFixedStyles(): void {
    console.log('Applying fixed styles to sidebar elements');

    // Find all nav-title elements in the sidebar and make them visible
    const navTitles = document.querySelectorAll('.sidebar .nav-title, c-sidebar-nav-title, .sidebar-nav .nav-title');
    console.log(`Found ${navTitles.length} nav titles`);

    navTitles.forEach(title => {
      this.renderer.setStyle(title, 'opacity', '1');
      this.renderer.setStyle(title, 'visibility', 'visible');
      this.renderer.setStyle(title, 'display', 'block');
      this.renderer.setStyle(title, 'color', '#fff');
      this.renderer.setStyle(title, 'font-weight', 'bold');
      this.renderer.setStyle(title, 'font-size', '1rem');
      this.renderer.setStyle(title, 'padding', '0.85rem 1.25rem');
      this.renderer.setStyle(title, 'margin-top', '1.25rem');
      this.renderer.setStyle(title, 'margin-bottom', '0.75rem');
      this.renderer.setStyle(title, 'text-transform', 'uppercase');
      this.renderer.setStyle(title, 'background-color', 'rgba(0, 0, 0, 0.15)');
      this.renderer.setStyle(title, 'border-radius', '4px');
    });

    // Find all nav-link elements
    const navLinks = document.querySelectorAll('.sidebar .nav-link, .sidebar-nav .nav-link');
    console.log(`Found ${navLinks.length} nav links`);

    navLinks.forEach(link => {
      this.renderer.setStyle(link, 'opacity', '1');
      this.renderer.setStyle(link, 'visibility', 'visible');
      this.renderer.setStyle(link, 'color', '#fff');
      this.renderer.setStyle(link, 'padding', '0.85rem 1.25rem');
      this.renderer.setStyle(link, 'margin', '0.25rem 0.75rem');
      this.renderer.setStyle(link, 'border-radius', '4px');
      this.renderer.setStyle(link, 'font-size', '1rem');
    });

    // Fix the sidebar container
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) {
      console.log('Fixing sidebar container');
      this.renderer.setStyle(sidebar, 'width', '280px');
      this.renderer.setStyle(sidebar, 'min-width', '280px');
      this.renderer.setStyle(sidebar, 'background-color', '#2c2c34');
    }

    // Fix sidebar navigation container
    const sidebarNav = document.querySelector('.sidebar-nav');
    if (sidebarNav) {
      console.log('Fixing sidebar navigation container');
      this.renderer.setStyle(sidebarNav, 'width', '100%');
      this.renderer.setStyle(sidebarNav, 'opacity', '1');
      this.renderer.setStyle(sidebarNav, 'visibility', 'visible');
    }

    // Fix nav icons
    const navIcons = document.querySelectorAll('.sidebar .nav-icon, .sidebar-nav .nav-icon, svg.nav-icon');
    console.log(`Found ${navIcons.length} nav icons`);

    navIcons.forEach(icon => {
      this.renderer.setStyle(icon, 'opacity', '1');
      this.renderer.setStyle(icon, 'visibility', 'visible');
      this.renderer.setStyle(icon, 'color', '#fff');
      this.renderer.setStyle(icon, 'fill', 'rgba(255, 255, 255, 0.8)');
    });
  }

  /**
   * Toggle sidebar foldable state
   */
  toggleSidebarUnfoldable(): void {
    this.sidebarUnfoldable = !this.sidebarUnfoldable;
    setTimeout(() => {
      this.fixSidebarStyles();
    }, 100);
  }

  logout() {
    this.authService.logout();
  }
}
