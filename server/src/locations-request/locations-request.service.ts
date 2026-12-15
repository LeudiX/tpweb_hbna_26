import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { buildPagination, toPaginatedResult } from '../common/helpers/pagination.helpers.js';
import { buildOrderBy } from '../common/helpers/pagination.helpers.js';
import {
  assertOwner,
  isManager,
  type CurrentUser,
} from '../common/helpers/ownership.helpers.js';
import type { CreateLocationsRequestDto } from './dto/create-locations-request.dto.js';
import type { UpdateLocationsRequestDto } from './dto/update-locations-request.dto.js';
import type {
  ApproveLocationsRequestDto,
  RejectLocationsRequestDto,
} from './dto/decision-locations-request.dto.js';
import { LocationRequestStatus } from '../generated/prisma/enums.js';

@Injectable()
export class LocationsRequestService {
  constructor(private readonly prisma: PrismaService) {}

  create(data: CreateLocationsRequestDto, user: CurrentUser) {
    if (isManager(user)) {
      return this.prisma.locationRequest.create({
        data: { ...data, applicantId: user.id },
      });
    }

    // Un usuario normal no puede asignarse un administrador, una ubicación ni un
    // estado distinto de `pending` al crear su solicitud.
    const createData = {
      ...data,
      applicantId: user.id,
      status: LocationRequestStatus.pending,
    };
    delete createData.managerId;
    delete createData.locationId;
    delete createData.response;

    return this.prisma.locationRequest.create({ data: createData });
  }

  async findAll(query: PaginationQueryDto, user: CurrentUser) {
    const { page, limit, skip, take } = buildPagination(query.page, query.limit);
    const filters = query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' as const } },
            { description: { contains: query.search,   mode: 'insensitive' as const } },
            { reason: { contains: query.search, mode: 'insensitive' as const } },
            { response: { contains: query.search, mode: 'insensitive' as const } },
          ],
        }
      : {};
    // Un usuario normal solo puede consultar sus propias solicitudes.
    const where = isManager(user)
      ? filters
      : { ...filters, applicantId: user.id };
    const orderBy = buildOrderBy(
      query.sort,
      query.order,
      ['name', 'status', 'created_at'] as const,
      'created_at',
    );

    const [total, data] = await Promise.all([
      this.prisma.locationRequest.count({ where }),
      this.prisma.locationRequest.findMany({ where, skip, take, orderBy }),
    ]);

    return toPaginatedResult(data, total, page, limit);
  }

  async findOne(id: string, user: CurrentUser) {
    const locationRequest = await this.getById(id);
    assertOwner(
      locationRequest.applicantId,
      user,
      'Solo el solicitante o un administrador puede consultar esta solicitud',
    );

    return locationRequest;
  }

  private async getById(id: string) {
    const locationRequest = await this.prisma.locationRequest.findUnique({ where: { id } });

    if (!locationRequest) {
      throw new NotFoundException(`Solicitud de ubicación con id ${id} no encontrada`);
    }

    return locationRequest;
  }

  async update(
    id: string,
    data: UpdateLocationsRequestDto,
    user: CurrentUser,
  ) {
    const locationRequest = await this.getById(id);
    assertOwner(
      locationRequest.applicantId,
      user,
      'Solo el solicitante o un administrador puede editar esta solicitud',
    );

    if (isManager(user)) {
      return this.prisma.locationRequest.update({ where: { id }, data });
    }

    // El solicitante solo puede editar el contenido de su propuesta.
    const updateData = { ...data };
    delete updateData.managerId;
    delete updateData.locationId;
    delete updateData.done_at;
    delete updateData.response;
    delete updateData.status;

    return this.prisma.locationRequest.update({
      where: { id },
      data: updateData,
    });
  }

  async remove(id: string, user: CurrentUser) {
    const locationRequest = await this.getById(id);
    assertOwner(
      locationRequest.applicantId,
      user,
      'Solo el solicitante o un administrador puede eliminar esta solicitud',
    );

    return this.prisma.locationRequest.delete({ where: { id } });
  }

  async approve(
    id: string,
    data: ApproveLocationsRequestDto,
    user: CurrentUser,
  ) {
    this.assertManager(user);
    const request = await this.getById(id);

    if (request.status !== LocationRequestStatus.pending) {
      throw new BadRequestException('La solicitud ya ha sido revisada.');
    }

    return this.prisma.$transaction(async (tx) => {
      const location = await tx.location.create({
        data: {
          mapId: request.mapId,
          categoryId: request.categoryId,
          name: request.name,
          description: request.description ?? '',
          latitude: request.latitude,
          longitude: request.longitude,
          its_official: data.official ?? false,
          address: 'Campus UCI · propuesta de la comunidad',
          hours: 'Consulta los horarios en el lugar',
          visits: 0,
          art: 'faculty',
        },
      });

      return tx.locationRequest.update({
        where: { id },
        data: {
          status: LocationRequestStatus.approved,
          response:
            data.response ??
            'La localización ha sido añadida al mapa del campus.',
          managerId: user.id,
          locationId: location.id,
          done_at: new Date(),
        },
      });
    });
  }

  async reject(
    id: string,
    data: RejectLocationsRequestDto,
    user: CurrentUser,
  ) {
    this.assertManager(user);
    const request = await this.getById(id);

    if (request.status !== LocationRequestStatus.pending) {
      throw new BadRequestException('La solicitud ya ha sido revisada.');
    }

    return this.prisma.locationRequest.update({
      where: { id },
      data: {
        status: LocationRequestStatus.rejected,
        response: data.reason,
        managerId: user.id,
        done_at: new Date(),
      },
    });
  }

  private assertManager(user: CurrentUser) {
    if (!isManager(user)) {
      throw new ForbiddenException('Solo un administrador puede revisar solicitudes.');
    }
  }
}
