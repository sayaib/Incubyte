import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { EmployeeQueryDto } from './dto/employee-query.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

@Injectable()
export class EmployeesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createEmployeeDto: CreateEmployeeDto) {
    try {
      return await this.prisma.employee.create({
        data: {
          ...createEmployeeDto,
          joiningDate: new Date(createEmployeeDto.joiningDate),
        },
      });
    } catch (error) {
      this.handleKnownPrismaError(error);
      throw error;
    }
  }

  async findAll(query: EmployeeQueryDto) {
    const { page, limit, sortBy, sortOrder } = query;
    const where = this.buildWhere(query);
    const skip = (page - 1) * limit;

    const [data, total] = await this.prisma.$transaction([
      this.prisma.employee.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          [sortBy]: sortOrder,
        },
      }),
      this.prisma.employee.count({ where }),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
    });

    if (!employee) {
      throw new NotFoundException(`Employee ${id} was not found`);
    }

    return employee;
  }

  async update(id: string, updateEmployeeDto: UpdateEmployeeDto) {
    await this.ensureExists(id);

    try {
      return await this.prisma.employee.update({
        where: { id },
        data: {
          ...updateEmployeeDto,
          joiningDate: updateEmployeeDto.joiningDate
            ? new Date(updateEmployeeDto.joiningDate)
            : undefined,
        },
      });
    } catch (error) {
      this.handleKnownPrismaError(error);
      throw error;
    }
  }

  async remove(id: string) {
    await this.ensureExists(id);

    await this.prisma.employee.delete({
      where: { id },
    });

    return { id };
  }

  private buildWhere(query: EmployeeQueryDto): Prisma.EmployeeWhereInput {
    const where: Prisma.EmployeeWhereInput = {};

    if (query.department) {
      where.department = query.department;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.role) {
      where.role = {
        contains: query.role,
      };
    }

    if (query.search) {
      where.OR = [
        { employeeCode: { contains: query.search } },
        { firstName: { contains: query.search } },
        { lastName: { contains: query.search } },
        { email: { contains: query.search } },
      ];
    }

    return where;
  }

  private async ensureExists(id: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!employee) {
      throw new NotFoundException(`Employee ${id} was not found`);
    }
  }

  private handleKnownPrismaError(error: unknown) {
    if (this.isPrismaErrorCode(error, 'P2002')) {
      throw new ConflictException('Employee code or email already exists');
    }
  }

  private isPrismaErrorCode(error: unknown, code: string) {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError ||
      (typeof error === 'object' && error !== null && 'code' in error)
    )
      ? (error as { code?: string }).code === code
      : false;
  }
}
