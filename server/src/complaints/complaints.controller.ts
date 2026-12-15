import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { ComplaintsService } from './complaints.service.js';
import { createComplaintSchema, type CreateComplaintDto } from './dto/create-complaint.dto.js';
import { updateComplaintSchema, type UpdateComplaintDto } from './dto/update-complaint.dto.js';
import { paginationQuerySchema, type PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/interfaces/authuser.interface.js';
import { Role } from '../generated/prisma/enums.js';

@Controller('complaints')
export class ComplaintsController {
  constructor(private readonly complaintsService: ComplaintsService) {}

  @Roles(Role.user, Role.manager)
  @Post()
  createComplaint(
    @Body({ schema: createComplaintSchema }) createComplaintDto: CreateComplaintDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.complaintsService.create(createComplaintDto, user);
  }

  @Roles(Role.manager)
  @Get()
  getAllComplaints(@Query({ schema: paginationQuerySchema }) query: PaginationQueryDto) {
    return this.complaintsService.findAll(query);
  }

  @Roles(Role.manager)
  @Get(':id')
  getComplaint(@Param('id') id: string) {
    return this.complaintsService.findOne(id);
  }

  @Roles(Role.user, Role.manager)
  @Patch(':id')
  updateComplaint(
    @Param('id') id: string,
    @Body({ schema: updateComplaintSchema }) updateComplaintDto: UpdateComplaintDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.complaintsService.update(id, updateComplaintDto, user);
  }

  @Roles(Role.user, Role.manager)
  @Delete(':id')
  removeComplaint(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.complaintsService.remove(id, user);
  }
}
