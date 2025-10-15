import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { OptionsService } from './options.service';
import { CreateOptionDto } from './dto/create-options.dto';
import { UpdateOptionDto } from './dto/update-options.dto';
import { Option } from './entities/option.entity';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { RolesGuard } from 'src/roles/roles.guard';
import { Roles } from 'src/roles/roles.decorator';
import { Role } from 'src/roles/roles.enum';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiBody } from '@nestjs/swagger';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { Public } from 'src/common/decorators/public.decorator';

@ApiTags('options')
@Controller('options')
export class OptionsController {
  constructor(private readonly optionsService: OptionsService) { }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create a new option' })
  @ApiResponse({ status: 201, description: 'Option successfully created', type: Option })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  @ApiBody({ type: CreateOptionDto })
  create(@Body() createOptionDto: CreateOptionDto, @CurrentUser() user) {
    // For admin agence, set the agenceId from their profile
    if (user.role === Role.ADMIN_AGENCE) {
      return this.optionsService.createForAgence(createOptionDto, user.id);
    }
    // For super admin, use the provided agenceId or null
    return this.optionsService.create(createOptionDto);
  }

  // PUBLIC: Get all options
  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all options' })
  @ApiResponse({ status: 200, description: 'List of all options', type: [Option] })
  async findAll(): Promise<Option[]> {
    return this.optionsService.findAll();
  }

  // PUBLIC: Get options by agency
  @Get('agence/:agenceId')
  @Public()
  @ApiOperation({ summary: 'Get options by agency' })
  @ApiParam({ name: 'agenceId', description: 'ID of the agency' })
  @ApiResponse({ status: 200, description: 'List of options for the specified agency', type: [Option] })
  @ApiResponse({ status: 404, description: 'Agency not found' })
  async findByAgence(@Param('agenceId') agenceId: string): Promise<Option[]> {
    return this.optionsService.findByAgence(agenceId);
  }

  // PUBLIC: Get option by ID
  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get option by ID' })
  @ApiParam({ name: 'id', description: 'ID of the option' })
  @ApiResponse({ status: 200, description: 'Option details', type: Option })
  @ApiResponse({ status: 404, description: 'Option not found' })
  findOne(@Param('id') id: string) {
    return this.optionsService.findOne(+id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update an option' })
  @ApiParam({ name: 'id', description: 'ID of the option to update' })
  @ApiBody({ type: UpdateOptionDto })
  @ApiResponse({ status: 200, description: 'Option successfully updated', type: Option })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Option not found' })
  update(@Param('id') id: string, @Body() updateOptionDto: UpdateOptionDto, @CurrentUser() user) {
    if (user.role === Role.ADMIN_AGENCE) {
      return this.optionsService.updateForAgence(+id, updateOptionDto, user.id);
    }
    return this.optionsService.update(+id, updateOptionDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN_AGENCE)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete an option' })
  @ApiParam({ name: 'id', description: 'ID of the option to delete' })
  @ApiResponse({ status: 200, description: 'Option successfully deleted' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Option not found' })
  remove(@Param('id') id: string, @CurrentUser() user) {
    if (user.role === Role.ADMIN_AGENCE) {
      return this.optionsService.removeForAgence(+id, user.id);
    }
    return this.optionsService.remove(+id);
  }

  @Get('count')
  @ApiOperation({ summary: 'Get total count of options in the database' })
  @ApiResponse({ status: 200, description: 'Total count of options' })
  async getCount() {
    const options = await this.optionsService.findAll();
    return {
      total: options.length,
      options: options.map(option => ({
        id: option.id,
        nom: option.nom,
        tarif: option.tarif
      }))
    };
  }
}
