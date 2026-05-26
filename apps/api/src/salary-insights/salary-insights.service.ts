import { Injectable } from '@nestjs/common';
import { EmployeeStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SalaryInsightsService {
  constructor(private readonly prisma: PrismaService) {}

  async salaryByCountry() {
    const rows = await this.prisma.employee.groupBy({
      by: ['country'],
      where: {
        status: EmployeeStatus.ACTIVE,
      },
      _count: {
        _all: true,
      },
      _min: {
        annualSalaryCents: true,
      },
      _max: {
        annualSalaryCents: true,
      },
      _avg: {
        annualSalaryCents: true,
      },
      orderBy: {
        country: 'asc',
      },
    });

    return rows.map((row) => ({
      country: row.country,
      employeeCount: row._count._all,
      minSalaryCents: row._min.annualSalaryCents ?? 0,
      maxSalaryCents: row._max.annualSalaryCents ?? 0,
      avgSalaryCents: this.roundNullable(row._avg.annualSalaryCents),
    }));
  }

  async minSalaryByCountry() {
    const rows = await this.salaryByCountry();

    return rows.map(({ country, employeeCount, minSalaryCents }) => ({
      country,
      employeeCount,
      minSalaryCents,
    }));
  }

  async maxSalaryByCountry() {
    const rows = await this.salaryByCountry();

    return rows.map(({ country, employeeCount, maxSalaryCents }) => ({
      country,
      employeeCount,
      maxSalaryCents,
    }));
  }

  async avgSalaryByCountry() {
    const rows = await this.salaryByCountry();

    return rows.map(({ country, employeeCount, avgSalaryCents }) => ({
      country,
      employeeCount,
      avgSalaryCents,
    }));
  }

  async averageByJobTitleAndCountry() {
    const rows = await this.prisma.employee.groupBy({
      by: ['role', 'country'],
      where: {
        status: EmployeeStatus.ACTIVE,
      },
      _count: {
        _all: true,
      },
      _avg: {
        annualSalaryCents: true,
      },
      orderBy: [
        {
          country: 'asc',
        },
        {
          role: 'asc',
        },
      ],
    });

    return rows.map((row) => ({
      jobTitle: row.role,
      country: row.country,
      employeeCount: row._count._all,
      avgSalaryCents: this.roundNullable(row._avg.annualSalaryCents),
    }));
  }

  async hrMetrics() {
    const [
      totalEmployees,
      activeEmployees,
      headcountByCountry,
      headcountByDepartment,
      headcountByEmploymentType,
      headcountByStatus,
      payrollByCountry,
      averageSalaryByDepartment,
      recentJoiners,
    ] = await this.prisma.$transaction([
      this.prisma.employee.count(),
      this.prisma.employee.count({
        where: {
          status: EmployeeStatus.ACTIVE,
        },
      }),
      this.prisma.employee.groupBy({
        by: ['country'],
        _count: {
          _all: true,
        },
        orderBy: {
          country: 'asc',
        },
      }),
      this.prisma.employee.groupBy({
        by: ['department'],
        where: {
          status: EmployeeStatus.ACTIVE,
        },
        _count: {
          _all: true,
        },
        orderBy: {
          department: 'asc',
        },
      }),
      this.prisma.employee.groupBy({
        by: ['employmentType'],
        _count: {
          _all: true,
        },
        orderBy: {
          employmentType: 'asc',
        },
      }),
      this.prisma.employee.groupBy({
        by: ['status'],
        _count: {
          _all: true,
        },
        orderBy: {
          status: 'asc',
        },
      }),
      this.prisma.employee.groupBy({
        by: ['country'],
        where: {
          status: EmployeeStatus.ACTIVE,
        },
        _sum: {
          annualSalaryCents: true,
        },
        _avg: {
          annualSalaryCents: true,
        },
        orderBy: {
          country: 'asc',
        },
      }),
      this.prisma.employee.groupBy({
        by: ['department'],
        where: {
          status: EmployeeStatus.ACTIVE,
        },
        _avg: {
          annualSalaryCents: true,
        },
        orderBy: {
          department: 'asc',
        },
      }),
      this.prisma.employee.count({
        where: {
          joiningDate: {
            gte: this.monthsAgo(6),
          },
        },
      }),
    ]);

    return {
      totalEmployees,
      activeEmployees,
      inactiveEmployees: totalEmployees - activeEmployees,
      activeRate: this.rate(activeEmployees, totalEmployees),
      recentJoinersLastSixMonths: recentJoiners,
      headcountByCountry: headcountByCountry.map((row) => ({
        country: row.country,
        employeeCount: row._count._all,
      })),
      headcountByDepartment: headcountByDepartment.map((row) => ({
        department: row.department,
        employeeCount: row._count._all,
      })),
      headcountByEmploymentType: headcountByEmploymentType.map((row) => ({
        employmentType: row.employmentType,
        employeeCount: row._count._all,
      })),
      headcountByStatus: headcountByStatus.map((row) => ({
        status: row.status,
        employeeCount: row._count._all,
      })),
      payrollByCountry: payrollByCountry.map((row) => ({
        country: row.country,
        totalPayrollCents: row._sum.annualSalaryCents ?? 0,
        avgSalaryCents: this.roundNullable(row._avg.annualSalaryCents),
      })),
      averageSalaryByDepartment: averageSalaryByDepartment.map((row) => ({
        department: row.department,
        avgSalaryCents: this.roundNullable(row._avg.annualSalaryCents),
      })),
    };
  }

  async summary() {
    const [salaryByCountry, averageByJobTitleAndCountry, hrMetrics] =
      await Promise.all([
        this.salaryByCountry(),
        this.averageByJobTitleAndCountry(),
        this.hrMetrics(),
      ]);

    return {
      salaryByCountry,
      averageByJobTitleAndCountry,
      hrMetrics,
    };
  }

  private roundNullable(value: number | null) {
    return value === null ? 0 : Math.round(value);
  }

  private rate(numerator: number, denominator: number) {
    return denominator === 0 ? 0 : Number((numerator / denominator).toFixed(4));
  }

  private monthsAgo(months: number) {
    const date = new Date();
    date.setMonth(date.getMonth() - months);
    return date;
  }
}
