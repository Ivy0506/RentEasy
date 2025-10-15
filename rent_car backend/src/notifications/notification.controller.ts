import { Controller, Get, Put, Param, UseGuards, Body, Post, ForbiddenException } from '@nestjs/common';
import { NotificationService } from './notification.service';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { User } from 'src/users/entities/user.entity';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { Role } from 'src/roles/roles.enum';

@ApiBearerAuth('JWT-auth')
@ApiTags('Notifications')
@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationController {
    constructor(private readonly notificationService: NotificationService) {}

    @Get()
    @ApiOperation({ summary: 'Get notifications for the current user based on their role' })
    @ApiResponse({ status: 200, description: 'Returns filtered notifications based on user role' })
    async getNotifications(@CurrentUser() user: User) {
        return this.notificationService.getUserNotifications(user.id, user.role);
    }

    @Get('unread-count')
    @ApiOperation({ summary: 'Get unread notifications count' })
    @ApiResponse({ status: 200, description: 'Returns the count of unread notifications' })
    async getUnreadCount(@CurrentUser() user: User): Promise<number> {
        return this.notificationService.getUnreadCount(user.id, user.role);
    }

    @Get('unread')
    @ApiOperation({ summary: 'Get all unread notifications for the current user' })
    @ApiResponse({ status: 200, description: 'Returns all unread notifications' })
    async getUnreadNotifications(@CurrentUser() user: User) {
        return this.notificationService.getUnreadNotifications(user.id, user.role);
    }

    @Put(':id/mark-read')
    @ApiOperation({ summary: 'Mark a notification as read' })
    @ApiResponse({ status: 200, description: 'Notification marked as read' })
    async markAsRead(
        @Param('id') notificationId: string,
        @CurrentUser() user: User
    ): Promise<void> {
        return this.notificationService.markAsRead(notificationId, user.id);
    }

    @Put('mark-all-read')
    @ApiOperation({ summary: 'Mark all notifications as read' })
    @ApiResponse({ status: 200, description: 'All notifications marked as read' })
    async markAllAsRead(@CurrentUser() user: User): Promise<void> {
        return this.notificationService.markAllAsRead(user.id);
    }

    @Get('preferences')
    @ApiOperation({ summary: 'Get notification preferences' })
    @ApiResponse({ status: 200, description: 'Returns notification preferences' })
    async getNotificationPreferences(@CurrentUser() user: User) {
        return this.notificationService.getNotificationPreferences(user.id);
    }

    @Put('preferences')
    @ApiOperation({ summary: 'Update notification preferences' })
    @ApiResponse({ status: 200, description: 'Preferences updated successfully' })
    async updateNotificationPreferences(
        @CurrentUser() user: User,
        @Body() preferences: any
    ) {
        return this.notificationService.updateNotificationPreferences(user.id, preferences);
    }

    @Post('by-user')
    @ApiOperation({ summary: 'Get notifications for a specific user/role/agency (backoffice use)' })
    @ApiResponse({ status: 200, description: 'Returns filtered notifications' })
    async getNotificationsByUser(@Body() body: { userId: string, role: Role, agencyId?: string }, @CurrentUser() requester: User) {
        // Only super admin or admin agence can use this endpoint
        if (![Role.SUPER_ADMIN, Role.ADMIN_AGENCE].includes(requester.role)) {
            throw new ForbiddenException('Access denied');
        }
        return this.notificationService.getNotificationsByUserRoleAgency(body.userId, body.role, body.agencyId, requester);
    }
} 