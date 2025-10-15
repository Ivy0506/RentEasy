import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards
} from '@nestjs/common';
import { CategorieService } from './categorie.service';
import { CreateCategorieDto } from './dto/create-categorie.dto';
import { UpdateCategorieDto } from './dto/update-categorie.dto';
import { Categorie } from './entites/categorie.entity';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { Public } from 'src/common/decorators/public.decorator';

@ApiTags('Catégories')
@Controller('categorie')
export class CategorieController {
  constructor(private readonly categorieService: CategorieService) { }

  // 1️⃣ Récupérer toutes les catégories
  @Get('getall')
  @Public()
  async findAll(): Promise<{ data: Categorie[] }> {
    const categories = await this.categorieService.findAll();
    return { data: categories };
  }

  // 2️⃣ Créer une nouvelle catégorie
  @Post('add')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard)
  async create(@Body() createCategorieDto: CreateCategorieDto): Promise<Categorie> {
    return this.categorieService.create(createCategorieDto);
  }

  // 3️⃣ Mettre à jour une catégorie (par ID)
  @Put(':id')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard)
  async update(
    @Param('id') id: number,
    @Body() updateCategorieDto: UpdateCategorieDto
  ): Promise<Categorie> {
    return this.categorieService.update(id, updateCategorieDto);
  }

  // 4️⃣ Supprimer une catégorie (par ID)
  @Delete(':id')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard)
  async delete(@Param('id') id: number): Promise<{ message: string }> {
    return this.categorieService.delete(+id);
  }
}