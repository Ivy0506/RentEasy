import { Injectable } from '@nestjs/common';
import { Role } from './roles.enum';

@Injectable()
export class RolesService {
  private readonly roles: Role[] = [Role.SUPER_ADMIN, Role.ADMIN_AGENCE, Role.CLIENT];

  getAllRoles(): Role[] {
    return this.roles;
  }

  isValidRole(role: string): boolean {
    // Assurez-vous que le rôle est en minuscules avant de le valider
    return this.roles.includes(role.toLowerCase() as Role);
  }
}
