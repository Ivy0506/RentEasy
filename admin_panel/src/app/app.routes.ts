import { Routes } from '@angular/router';
import { DefaultLayoutComponent } from './layout';
import { DashboardComponent } from './views/dashboard/dashboard.component';
import { VehiculeComponent } from './views/vehicule/vehicule.component';
import { AgenceComponent } from './views/agence/agence.component';
import { ClientComponent } from './views/client/client.component';
import { ReservationComponent } from './views/reservation/reservation.component';
import { AnnulationComponent } from './views/annulation/annulation.component';
import { AvisComponent } from './views/avis/avis.component';
import { ChartsComponent } from './views/charts/charts.component';
import { RoleGuard } from './guards/role.guard';
import { DebugComponent } from './views/debug/debug.component';
import { ApiStatusComponent } from './views/debug/api-status.component';
import { MarqueComponent } from './views/marque/marque.component';
import { ModelComponent } from './views/model/model.component';
import { AdminAgencesComponent } from './views/admin-agences/admin-agences.component';
import { authGuard } from './guards/auth.guard';
import { ProfileComponent } from './views/profile/profile.component';
import { SuperAdminDashboardComponent } from './views/super-admin-dashboard/super-admin-dashboard.component';
//import { Client } from './views/client/client.component';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: '',
    component: DefaultLayoutComponent,
    canActivate: [RoleGuard],  // Apply the guard to all child routes
    data: {
      title: 'Home'
    },
    children: [
      // Super Admin Dashboard
      {
        path: 'dashboard',
        component: SuperAdminDashboardComponent,
        canActivate: [RoleGuard],
        data: {
          title: 'Dashboard',
          roles: ['SUPER_ADMIN']
        }
      },
      // Admin Agence Dashboard
      {
        path: 'admin-dashboard',
        component: DashboardComponent,
        canActivate: [RoleGuard],
        data: {
          title: 'Dashboard',
          roles: ['ADMIN_AGENCE']
        }
      },

      // Gestion des Agences
      {
        path: 'agence',
        component: AgenceComponent,
        canActivate: [RoleGuard],
        data: {
          title: 'Liste des Agences',
          roles: ['SUPER_ADMIN'] // Only super admin can access
        }
      },
      {
        path: 'agence/new',
        component: AgenceComponent,
        canActivate: [RoleGuard],
        data: {
          title: 'Nouvelle Agence',
          action: 'new',
          roles: ['SUPER_ADMIN']
        }
      },
      {
        path: 'agence/:id',
        component: AgenceComponent,
        canActivate: [RoleGuard],
        data: {
          title: 'Détails de l\'Agence',
          action: 'view',
          roles: ['SUPER_ADMIN']
        }
      },
      {
        path: 'agence/:id/edit',
        component: AgenceComponent,
        canActivate: [RoleGuard],
        data: {
          title: 'Modifier l\'Agence',
          action: 'edit',
          roles: ['SUPER_ADMIN']
        }
      },

      // Gestion des Administrateurs d'Agence
      {
        path: 'admins',
        component: AdminAgencesComponent,
        canActivate: [RoleGuard],
        data: {
          title: 'Administrateurs',
          roles: ['SUPER_ADMIN']
        }
      },
      {
        path: 'admins/new',
        component: AdminAgencesComponent,
        canActivate: [RoleGuard],
        data: {
          title: 'Nouvel Administrateur',
          action: 'new',
          roles: ['SUPER_ADMIN']
        }
      },
      {
        path: 'admins/:id',
        component: AdminAgencesComponent,
        canActivate: [RoleGuard],
        data: {
          title: 'Détails de l\'Administrateur',
          action: 'view',
          roles: ['SUPER_ADMIN']
        }
      },
      {
        path: 'admins/:id/edit',
        component: AdminAgencesComponent,
        canActivate: [RoleGuard],
        data: {
          title: 'Modifier l\'Administrateur',
          action: 'edit',
          roles: ['SUPER_ADMIN']
        }
      },

      // Gestion des Véhicules
      {
        path: 'vehicules',
        component: VehiculeComponent,
        data: {
          title: 'Liste des Véhicules'
        }
      },
      {
        path: 'vehicules/new',
        component: VehiculeComponent,
        data: {
          title: 'Nouveau Véhicule',
          action: 'new'
        }
      },
      {
        path: 'vehicules/:id',
        component: VehiculeComponent,
        data: {
          title: 'Détails du Véhicule',
          action: 'view'
        }
      },
      {
        path: 'vehicules/:id/edit',
        component: VehiculeComponent,
        data: {
          title: 'Modifier le Véhicule',
          action: 'edit'
        }
      },
      {
        path: 'vehicules/agence/:agenceId',
        component: VehiculeComponent,
        data: {
          title: 'Véhicules par Agence',
          filterBy: 'agence'
        }
      },

      // Gestion des Marques
      {
        path: 'marques',
        component: MarqueComponent,
        data: {
          title: 'Liste des Marques'
        }
      },
      {
        path: 'marques/new',
        component: MarqueComponent,
        data: {
          title: 'Nouvelle Marque',
          action: 'new'
        }
      },
      {
        path: 'marques/:id',
        component: MarqueComponent,
        data: {
          title: 'Détails de la Marque',
          action: 'view'
        }
      },
      {
        path: 'marques/:id/edit',
        component: MarqueComponent,
        data: {
          title: 'Modifier la Marque',
          action: 'edit'
        }
      },

      // Gestion des Modèles
      {
        path: 'modeles',
        component: ModelComponent,
        data: {
          title: 'Liste des Modèles'
        }
      },
      {
        path: 'modeles/new',
        component: ModelComponent,
        data: {
          title: 'Nouveau Modèle',
          action: 'new'
        }
      },
      {
        path: 'modeles/:id',
        component: ModelComponent,
        data: {
          title: 'Détails du Modèle',
          action: 'view'
        }
      },
      {
        path: 'modeles/:id/edit',
        component: ModelComponent,
        data: {
          title: 'Modifier le Modèle',
          action: 'edit'
        }
      },
      {
        path: 'modeles/marque/:marqueId',
        component: ModelComponent,
        data: {
          title: 'Modèles par Marque',
          filterBy: 'marque'
        }
      },

      // Gestion des Catégories
      {
        path: 'categories',
        loadComponent: () =>
          import('./views/category/category.component').then(m => m.CategoryComponent),
        data: {
          title: 'Liste des Catégories'
        }
      },
      {
        path: 'categories/new',
        loadComponent: () =>
          import('./views/category-add/category-add.component').then(m => m.CategoryAddComponent),
        data: {
          title: 'Nouvelle Catégorie',
          action: 'new'
        }
      },
      {
        path: 'categories/:id/edit',
        loadComponent: () =>
          import('./views/category-add/category-add.component').then(m => m.CategoryAddComponent),
        data: {
          title: 'Modifier la Catégorie',
          action: 'edit'
        }
      },

      // Client, Réservation, etc. (existing routes)
      {
        path: 'client',
        component: ClientComponent,
        data: {
          title: 'Clients'
        }
      },
      {
        path: 'reservation',
        component: ReservationComponent,
        data: {
          title: 'Réservations'
        }
      },
      {
        path: 'annulation',
        component: AnnulationComponent,
        data: {
          title: 'Annulations'
        }
      },
      {
        path: 'avis',
        component: AvisComponent,
        data: {
          title: 'Avis'
        }
      },
      {
        path: 'statistique',
        component: ChartsComponent,
        data: {
          title: 'Statistiques'
        }
      },
      {
        path: 'agence-stats',
        loadComponent: () => import('./components/agence-stats/agence-stats.component').then(m => m.AgenceStatsComponent),
        canActivate: [RoleGuard],
        data: {
          title: 'Statistiques des Agences',
          roles: ['SUPER_ADMIN']
        }
      },

      // Messaging System (for Admin Agence and Super Admin)
      {
        path: 'messages',
        loadComponent: () => import('./components/message-list/message-list.component').then(m => m.MessageListComponent),
        canActivate: [RoleGuard],
        data: {
          title: 'Messages',
          roles: ['SUPER_ADMIN', 'ADMIN_AGENCE']
        }
      },
      {
        path: 'messages/conversation/:messageId',
        loadComponent: () => import('./components/conversation/conversation.component').then(m => m.ConversationComponent),
        canActivate: [RoleGuard],
        data: {
          title: 'Conversation',
          roles: ['SUPER_ADMIN', 'ADMIN_AGENCE']
        }
      },

      // Profile
      {
        path: 'profile',
        component: ProfileComponent,
        canActivate: [authGuard],
        data: {
          title: 'Profile'
        }
      },

      // Debug routes
      {
        path: 'debug',
        component: DebugComponent,
        data: {
          title: 'API Debug'
        }
      },
      {
        path: 'api-status',
        component: ApiStatusComponent,
        data: {
          title: 'API Status'
        }
      },

      // ✅ Lazy-loaded modules (existing)
      {
        path: 'theme',
        loadChildren: () =>
          import('./views/theme/routes').then((m) => m.routes),
      },
      {
        path: 'base',
        loadChildren: () =>
          import('./views/base/routes').then((m) => m.routes),
      },
      {
        path: 'buttons',
        loadChildren: () =>
          import('./views/buttons/routes').then((m) => m.routes),
      },
      {
        path: 'forms',
        loadChildren: () =>
          import('./views/forms/routes').then((m) => m.routes),
      },
      {
        path: 'icons',
        loadChildren: () =>
          import('./views/icons/routes').then((m) => m.routes),
      },
      {
        path: 'notifications',
        loadChildren: () =>
          import('./views/notifications/routes').then((m) => m.routes),
      },
      {
        path: 'widgets',
        loadChildren: () =>
          import('./views/widgets/routes').then((m) => m.routes),
      },
      {
        path: 'charts',
        loadChildren: () =>
          import('./views/charts/routes').then((m) => m.routes),
      },
      {
        path: 'pages',
        loadChildren: () =>
          import('./views/pages/routes').then((m) => m.routes),
      }
    ]
  },

  // 🔒 Error & Auth Pages
  {
    path: '404',
    loadComponent: () =>
      import('./views/pages/page404/page404.component').then(
        (m) => m.Page404Component
      ),
    data: { title: 'Page 404' },
  },
  {
    path: '500',
    loadComponent: () =>
      import('./views/pages/page500/page500.component').then(
        (m) => m.Page500Component
      ),
    data: { title: 'Page 500' },
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./views/pages/login/login.component').then(
        (m) => m.LoginComponent
      ),
    data: { title: 'Login Page' },
  },
  {
    path: 'forgot-password',
    loadComponent: () => import('./views/pages/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent),
    data: {
      title: 'Forgot Password'
    }
  },
  {
    path: 'reset-password',
    loadComponent: () => import('./views/pages/reset-password/reset-password.component').then(m => m.ResetPasswordComponent),
    data: {
      title: 'Reset Password'
    }
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./views/pages/register/register.component').then(
        (m) => m.RegisterComponent
      ),
    data: { title: 'Register Page' },
  },
  // 🧼 Wildcard redirect
  { path: '**', redirectTo: '404' },
];