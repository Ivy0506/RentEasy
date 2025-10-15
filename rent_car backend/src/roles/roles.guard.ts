import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';
import { Role } from './roles.enum';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) { }

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    console.log('Required roles:', requiredRoles);

    if (!requiredRoles) {
      console.log('No role restrictions, access granted');
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    console.log('User role:', user?.role);
    console.log('User object:', user);

    if (!user || !user.role) {
      console.log('No user or role found, access denied');
      return false;
    }

    const hasRole = requiredRoles.includes(user.role as Role);
    console.log('User has required role:', hasRole);

    return hasRole;
  }
}
