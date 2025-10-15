import { INavData } from '@coreui/angular';
import { Role } from '../../models/role.enum'; // Import Role enum

// Define interface for the attributes
interface NavItemAttributes {
  role?: string[];
  onclick?: string;
}

// Extend INavData to include our typed attributes
interface CustomNavData extends INavData {
  attributes?: NavItemAttributes;
}

// Define a function to get navItems based on user role
export function getNavItems(role: string | null): CustomNavData[] {
  console.log('Generating navigation for role:', role);

  // First, add admin section - only for SUPER_ADMIN
  const adminNavItems: CustomNavData[] = [
    {
      title: true,
      name: 'Administration',
      attributes: { role: ['SUPER_ADMIN'] },
    },
    {
      name: 'Agences',
      url: '/agence',
      iconComponent: { name: 'cil-building' },
      attributes: { role: ['SUPER_ADMIN'] },
    },
    {
      name: 'Administrateurs',
      url: '/admins',
      iconComponent: { name: 'cil-people' },
      attributes: { role: ['SUPER_ADMIN'] },
    }
  ];

  // Dashboard for all users
  const commonNavItems: CustomNavData[] = [
    {
      name: 'Dashboard',
      url: role === 'ADMIN_AGENCE' ? '/admin-dashboard' : '/dashboard',
      iconComponent: { name: 'cil-speedometer' }
    },

    // Core features for car rental system
    {
      title: true,
      name: 'Gestion'
    },
    {
      name: 'Véhicules',
      url: '/vehicules',
      iconComponent: { name: 'cil-car-alt' }
    },
    {
      name: 'Marques',
      url: '/marques',
      iconComponent: { name: 'cil-tag' }
    },
    {
      name: 'Modèles',
      url: '/modeles',
      iconComponent: { name: 'cil-list' }
    },
    {
      name: 'Catégories',
      url: '/categories',
      iconComponent: { name: 'cil-layers' }
    },
    {
      name: 'Clients',
      url: '/client',
      iconComponent: { name: 'cil-user' }
    },
    {
      name: 'Réservations',
      url: '/reservation',
      iconComponent: { name: 'cil-calendar' }
    },
    {
      name: 'Avis',
      url: '/avis',
      iconComponent: { name: 'cil-star' }
    },
    {
      name: 'Messages',
      url: '/messages',
      iconComponent: { name: 'cil-envelope-open' },
      attributes: { role: [Role.SUPER_ADMIN, Role.ADMIN_AGENCE] }
    },

    // User settings
    {
      title: true,
      name: 'Utilisateur',
      class: 'mt-auto'
    },
    {
      name: 'Déconnexion',
      url: '/login',
      iconComponent: { name: 'cil-account-logout' },
      attributes: { onclick: 'localStorage.removeItem("token")' }
    }
  ];

  // Combine the sections based on user role
  let finalNavItems: CustomNavData[] = [];

  if (!role || role === 'SUPER_ADMIN') {
    // For SUPER_ADMIN, include admin section at the top
    finalNavItems = [...adminNavItems, ...commonNavItems];
  } else {
    // For other roles, just use common items
    finalNavItems = [...commonNavItems];
  }

  // If it's ADMIN_AGENCE, filter out items restricted to SUPER_ADMIN
  if (role === 'ADMIN_AGENCE') {
    finalNavItems = finalNavItems.filter(item => {
      // If this item has attributes with role restriction
      if (item.attributes && item.attributes.role) {
        // Only show if ADMIN_AGENCE is included in allowed roles
        return item.attributes.role.includes('ADMIN_AGENCE');
      }
      // Otherwise keep all items without role restrictions
      return true;
    });
    // Also filter out the 'Administration' section title
    finalNavItems = finalNavItems.filter(item => item.name !== 'Administration');
  }

  return finalNavItems;
}

// Default nav items for backward compatibility
export const navItems: CustomNavData[] = getNavItems(null);
