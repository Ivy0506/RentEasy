import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { ParametresService } from './parametres.service';
import { CreateParametresDto } from './dtos/create-parametres.dto';
import { UpdateParametresDto } from './dtos/update-parametres.dto';


@Controller('parametres')
export class ParametresController {
  constructor(private readonly parametresService: ParametresService) {}

  @Post()
  create(@Body() createParametresDto: CreateParametresDto) {
    return this.parametresService.create(createParametresDto);
  }

  @Get()
  findAll() {
    return this.parametresService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.parametresService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateParametresDto: UpdateParametresDto) {
    return this.parametresService.update(id, updateParametresDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.parametresService.remove(id);
  }
}
