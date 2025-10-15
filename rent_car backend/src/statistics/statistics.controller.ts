import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../roles/roles.guard';
import { Roles } from '../roles/roles.decorator';
import { Role } from '../roles/roles.enum';
import { StatisticsService } from './statistics.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { DashboardStatsDto, VehicleStatsDto, RevenueStatsDto } from './dto/statistics.dto';
import { SuperAdminStatsDto } from './dto/super-admin-stats.dto';

@ApiTags('Statistiques')
@Controller('statistics')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class StatisticsController {
  constructor(private readonly statisticsService: StatisticsService) {}

  @Get('dashboard')
  @Roles(Role.ADMIN_AGENCE, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Obtenir les statistiques du tableau de bord' })
  @ApiResponse({ 
    status: 200, 
    description: 'Statistiques du tableau de bord',
    type: DashboardStatsDto
  })
  async getDashboardStats(@CurrentUser() user: User): Promise<DashboardStatsDto> {
    const agenceId = user.role === Role.ADMIN_AGENCE ? user.agenceId : undefined;
    return this.statisticsService.getDashboardStats(agenceId);
  }

  @Get('vehicles')
  @Roles(Role.ADMIN_AGENCE, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Obtenir les statistiques détaillées des véhicules' })
  @ApiResponse({ 
    status: 200, 
    description: 'Statistiques des véhicules',
    type: [VehicleStatsDto]
  })
  async getVehicleStats(@CurrentUser() user: User): Promise<VehicleStatsDto[]> {
    const agenceId = user.role === Role.ADMIN_AGENCE ? user.agenceId : undefined;
    return this.statisticsService.getVehicleStats(agenceId);
  }

  @Get('revenue')
  @Roles(Role.ADMIN_AGENCE, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Obtenir les statistiques des revenus' })
  @ApiResponse({ 
    status: 200, 
    description: 'Statistiques des revenus',
    type: RevenueStatsDto
  })
  async getRevenueStats(@CurrentUser() user: User): Promise<RevenueStatsDto> {
    const agenceId = user.role === Role.ADMIN_AGENCE ? user.agenceId : undefined;
    return this.statisticsService.getRevenueStats(agenceId);
  }

  @Get('super-admin')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Obtenir les statistiques globales pour le Super Admin' })
  @ApiResponse({
    status: 200,
    description: 'Statistiques globales du Super Admin',
    type: SuperAdminStatsDto,
  })
  async getSuperAdminStats(): Promise<SuperAdminStatsDto> {
    return this.statisticsService.getSuperAdminStats();
  }
} 