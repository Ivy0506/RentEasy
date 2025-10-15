import { Controller, Get, UseGuards, ForbiddenException } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ActivityService } from './activity.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { Role } from '../roles/roles.enum';

@ApiTags('Activity')
@Controller('activity')
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @Get('recent')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obtenir les activités récentes (réservations, véhicules, clients, etc.)' })
  @ApiResponse({ status: 200, description: 'Liste des activités récentes' })
  @UseGuards(JwtAuthGuard)
  async getRecentActivities(@CurrentUser() user: User) {
    if (user.role === Role.SUPER_ADMIN) {
      return this.activityService.getRecentActivities();
    } else if (user.role === Role.ADMIN_AGENCE) {
      if (!user.agenceId) {
        throw new ForbiddenException('Aucune agence associée à cet utilisateur.');
      }
      return this.activityService.getRecentActivities(user.agenceId);
    } else {
      throw new ForbiddenException('Accès réservé aux administrateurs.');
    }
  }
} 