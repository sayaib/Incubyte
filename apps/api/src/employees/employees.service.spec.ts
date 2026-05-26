import { ConflictException, NotFoundException } from '@nestjs/common';
import { Department, EmployeeStatus, EmploymentType } from '@prisma/client';
import { EmployeesService } from './employees.service';

describe('EmployeesService', () => {
  const employee = {
    id: 'employee_1',
    employeeCode: 'EMP001',
    firstName: 'Asha',
    lastName: 'Rao',
    email: 'asha.rao@example.com',
    phone: null,
    department: Department.ENGINEERING,
    role: 'Software Engineer',
    employmentType: EmploymentType.FULL_TIME,
    status: EmployeeStatus.ACTIVE,
    joiningDate: new Date('2024-01-15'),
    location: 'Bengaluru',
    country: 'India',
    annualSalaryCents: 120000000,
    currency: 'INR',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const prisma = {
    employee: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  let service: EmployeesService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new EmployeesService(prisma as never);
  });

  it('creates an employee', async () => {
    prisma.employee.create.mockResolvedValue(employee);

    await expect(
      service.create({
        employeeCode: employee.employeeCode,
        firstName: employee.firstName,
        lastName: employee.lastName,
        email: employee.email,
        department: employee.department,
        role: employee.role,
        employmentType: employee.employmentType,
        joiningDate: '2024-01-15',
        country: employee.country,
        baseSalary: '1200000',
      }),
    ).resolves.toEqual(employee);
  });

  it('throws when an employee is missing', async () => {
    prisma.employee.findUnique.mockResolvedValue(null);

    await expect(service.findOne('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('maps unique constraint violations to conflicts', async () => {
    prisma.employee.create.mockRejectedValue({ code: 'P2002' });

    await expect(
      service.create({
        employeeCode: employee.employeeCode,
        firstName: employee.firstName,
        lastName: employee.lastName,
        email: employee.email,
        department: employee.department,
        role: employee.role,
        employmentType: employee.employmentType,
        joiningDate: '2024-01-15',
        country: employee.country,
        baseSalary: '1200000',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
