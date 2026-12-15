import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { MapsService } from './maps.service.js';
import { createMapSchema, type CreateMapDto } from './dto/create-map.dto.js';
import { updateMapSchema, type UpdateMapDto } from './dto/update-map.dto.js';
import { paginationQuerySchema, type PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { Public } from '../auth/decorators/public.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../generated/prisma/enums.js';

@Controller('maps')
export class MapsController {
  constructor(private readonly mapsService: MapsService) {}

  @Roles(Role.manager)
  @Post()
  createMap(@Body({ schema: createMapSchema }) createMapDto: CreateMapDto) {
    return this.mapsService.create(createMapDto);
  }

  @Public()
  @Get()
  getAllMaps(@Query({ schema: paginationQuerySchema }) query: PaginationQueryDto) {
    return this.mapsService.findAll(query);
  }

  @Public()
  @Get(':id')
  getMap(@Param('id') id: string) {
    return this.mapsService.findOne(id);
  }

  @Roles(Role.manager)
  @Patch(':id')
  updateMap(@Param('id') id: string, @Body({ schema: updateMapSchema }) updateMapDto: UpdateMapDto) {
    return this.mapsService.update(id, updateMapDto);
  }

  @Roles(Role.manager)
  @Delete(':id')
  removeMap(@Param('id') id: string) {
    return this.mapsService.remove(id);
  }
}
