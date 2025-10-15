import { Controller, Get, InternalServerErrorException, Query, UseGuards } from "@nestjs/common"
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiQuery } from "@nestjs/swagger"
import { User } from "../users/entities/user.entity"
import { CurrentUser } from "../common/decorators/current-user.decorator"
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard"
import { UsersService } from "../users/users.service"
import { Role } from "src/roles/roles.enum"

@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@ApiTags("Users")
@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiResponse({ status: 200, description: 'User profile', type: User })
  @ApiOperation({ summary: "Get current user profile" })
  @Get('profile')
  async getProfile(@CurrentUser() user: User) {
    return user;
  }

  
}