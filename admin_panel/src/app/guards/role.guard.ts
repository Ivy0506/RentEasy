import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { AuthService } from '../services/authService/auth.service';

@Injectable({
    providedIn: 'root'
})
export class RoleGuard implements CanActivate {
    constructor(private authService: AuthService, private router: Router) { }

    canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
        // Get the required roles from the route data
        const requiredRoles = route.data['roles'] as Array<string>;

        // Check if the user is authenticated
        if (!this.authService.isAuthenticated()) {
            this.router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
            return false;
        }

        // Get the user's role
        const userRole = this.authService.getRole();
        console.log('User role in guard:', userRole);
        console.log('Required roles:', requiredRoles);

        // If no roles are specified, allow access to any authenticated user
        if (!requiredRoles || requiredRoles.length === 0) {
            return true;
        }

        // SUPER_ADMIN can access everything
        if (userRole === 'SUPER_ADMIN') {
            console.log('SUPER_ADMIN has access to all routes');
            return true;
        }

        // Check if the user has one of the required roles
        if (requiredRoles && userRole && requiredRoles.includes(userRole)) {
            return true;
        }

        // If not, redirect to the unauthorized page
        console.log('Access denied, redirecting to unauthorized');
        this.router.navigate(['/unauthorized']);
        return false;
    }
} 