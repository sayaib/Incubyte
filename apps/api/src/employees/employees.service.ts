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
        data: this.toCreateData(createEmployeeDto),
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
        data: this.toUpdateData(updateEmployeeDto),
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

    if (query.country) {
      where.country = query.country;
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

  private toCreateData(
    dto: CreateEmployeeDto,
  ): Prisma.EmployeeUncheckedCreateInput {
    const { baseSalary, joiningDate, ...employeeData } = dto;

    return {
      ...employeeData,
      joiningDate: new Date(joiningDate),
      annualSalaryCents: this.toMinorUnits(baseSalary),
    };
  }

  private toUpdateData(
    dto: UpdateEmployeeDto,
  ): Prisma.EmployeeUncheckedUpdateInput {
    const { baseSalary, joiningDate, ...employeeData } = dto;

    return {
      ...employeeData,
      joiningDate: joiningDate ? new Date(joiningDate) : undefined,
      annualSalaryCents: baseSalary ? this.toMinorUnits(baseSalary) : undefined,
    };
  }

  private toMinorUnits(amount: string) {
    const [major, minor = ''] = amount.split('.');
    return Number(major) * 100 + Number(minor.padEnd(2, '0'));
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
