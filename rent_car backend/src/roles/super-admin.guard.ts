import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SUPER_ADMIN_ONLY } from './super-admin.decorator';
import { Role } from './roles.enum';

@Injectable()
export class SuperAdminGuard implements CanActivate {
    constructor(private reflector: Reflector) { }

    canActivate(context: ExecutionContext): boolean {
        const isSuperAdminOnly = this.reflector.getAllAndOverride<boolean>(SUPER_ADMIN_ONLY, [
            context.getHandler(),
            context.getClass(),
        ]);

        // Si le décorateur n'est pas présent, autoriser l'accès
        if (!isSuperAdminOnly) {
            return true;
        }

        const request = context.switchToHttp().getRequest();
        const user = request.user;

        // Vérifier si l'utilisateur existe et s'il est un super administrateur
        if (!user || user.role !== Role.SUPER_ADMIN) {
            throw new ForbiddenException('Cette action nécessite des privilèges de super administrateur');
        }

        return true;
    }
} 