import { Department, EmployeeStatus, EmploymentType } from '@prisma/client';
import { SalaryInsightsService } from './salary-insights.service';

describe('SalaryInsightsService', () => {
  const prisma = {
    employee: {
      groupBy: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  let service: SalaryInsightsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new SalaryInsightsService(prisma as never);
  });

  it('returns min, max, and average salary by country', async () => {
    prisma.employee.groupBy.mockResolvedValue([
      {
        country: 'India',
        _count: { _all: 2 },
        _min: { annualSalaryCents: 80000000 },
        _max: { annualSalaryCents: 120000000 },
        _avg: { annualSalaryCents: 100000000 },
      },
    ]);

    await expect(service.salaryByCountry()).resolves.toEqual([
      {
        country: 'India',
        employeeCount: 2,
        minSalaryCents: 80000000,
        maxSalaryCents: 120000000,
        avgSalaryCents: 100000000,
      },
    ]);
  });

  it('returns average salary by job title and country', async () => {
    prisma.employee.groupBy.mockResolvedValue([
      {
        role: 'Software Engineer',
        country: 'India',
        _count: { _all: 3 },
        _avg: { annualSalaryCents: 150000000 },
      },
    ]);

    await expect(service.averageByJobTitleAndCountry()).resolves.toEqual([
      {
        jobTitle: 'Software Engineer',
        country: 'India',
        employeeCount: 3,
        avgSalaryCents: 150000000,
      },
    ]);
  });

  it('returns HR metrics', async () => {
    prisma.$transaction.mockResolvedValue([
      10,
      8,
      [{ country: 'India', _count: { _all: 6 } }],
      [{ department: Department.ENGINEERING, _count: { _all: 4 } }],
      [{ employmentType: EmploymentType.FULL_TIME, _count: { _all: 7 } }],
      [{ status: EmployeeStatus.ACTIVE, _count: { _all: 8 } }],
      [
        {
          country: 'India',
          _sum: { annualSalaryCents: 900000000 },
          _avg: { annualSalaryCents: 150000000 },
        },
      ],
      [
        {
          department: Department.ENGINEERING,
          _avg: { annualSalaryCents: 180000000 },
        },
      ],
      2,
    ]);

    await expect(service.hrMetrics()).resolves.toMatchObject({
      totalEmployees: 10,
      activeEmployees: 8,
      inactiveEmployees: 2,
      activeRate: 0.8,
      recentJoinersLastSixMonths: 2,
      headcountByCountry: [{ country: 'India', employeeCount: 6 }],
      payrollByCountry: [
        {
          country: 'India',
          totalPayrollCents: 900000000,
          avgSalaryCents: 150000000,
        },
      ],
    });
  });
});
