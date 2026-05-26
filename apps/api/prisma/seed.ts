import {
  Department,
  EmployeeStatus,
  EmploymentType,
  PrismaClient,
} from '@prisma/client';
import type { Prisma } from '@prisma/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const prisma = new PrismaClient();

const EMPLOYEE_COUNT = 10_000;
const BATCH_SIZE = 500;
const RANDOM_SEED = 20260526;

const departments = Object.values(Department) as Department[];
const locationsByCountry: Record<string, string[]> = {
  India: [
    'Bengaluru',
    'Chennai',
    'Delhi',
    'Hyderabad',
    'Kolkata',
    'Mumbai',
    'Pune',
  ],
  'United States': [
    'Austin',
    'Chicago',
    'New York',
    'San Francisco',
    'Seattle',
  ],
  'United Kingdom': ['London', 'Manchester', 'Bristol', 'Edinburgh'],
  Germany: ['Berlin', 'Hamburg', 'Munich', 'Frankfurt'],
  Canada: ['Toronto', 'Vancouver', 'Montreal', 'Calgary'],
  Australia: ['Sydney', 'Melbourne', 'Brisbane', 'Perth'],
  Singapore: ['Singapore'],
};
const countries = Object.keys(locationsByCountry);

const rolesByDepartment: Record<Department, string[]> = {
  [Department.ENGINEERING]: [
    'Software Engineer',
    'Senior Software Engineer',
    'Staff Engineer',
    'Engineering Manager',
    'QA Engineer',
    'DevOps Engineer',
  ],
  [Department.PRODUCT]: [
    'Product Manager',
    'Senior Product Manager',
    'Product Analyst',
    'Product Owner',
  ],
  [Department.DESIGN]: [
    'Product Designer',
    'UX Researcher',
    'Visual Designer',
    'Design Manager',
  ],
  [Department.SALES]: [
    'Sales Executive',
    'Account Executive',
    'Sales Manager',
    'Business Development Representative',
  ],
  [Department.MARKETING]: [
    'Marketing Specialist',
    'Content Strategist',
    'Growth Marketer',
    'Marketing Manager',
  ],
  [Department.HR]: [
    'HR Executive',
    'Recruiter',
    'People Operations Specialist',
    'HR Manager',
  ],
  [Department.FINANCE]: [
    'Accountant',
    'Financial Analyst',
    'Payroll Specialist',
    'Finance Manager',
  ],
  [Department.OPERATIONS]: [
    'Operations Associate',
    'Operations Manager',
    'Program Manager',
    'Business Analyst',
  ],
  [Department.SUPPORT]: [
    'Support Engineer',
    'Customer Success Associate',
    'Customer Success Manager',
    'Technical Support Specialist',
  ],
  [Department.LEGAL]: [
    'Legal Associate',
    'Compliance Specialist',
    'Legal Counsel',
    'Contracts Manager',
  ],
};

const salaryRangesByDepartment: Record<Department, [number, number]> = {
  [Department.ENGINEERING]: [900_000, 4_500_000],
  [Department.PRODUCT]: [1_000_000, 4_200_000],
  [Department.DESIGN]: [700_000, 3_200_000],
  [Department.SALES]: [550_000, 3_800_000],
  [Department.MARKETING]: [550_000, 2_800_000],
  [Department.HR]: [450_000, 2_400_000],
  [Department.FINANCE]: [600_000, 3_000_000],
  [Department.OPERATIONS]: [450_000, 2_500_000],
  [Department.SUPPORT]: [400_000, 2_200_000],
  [Department.LEGAL]: [900_000, 4_000_000],
};

async function main() {
  const firstNames = readLines('first_names.txt');
  const lastNames = readLines('last_names.txt');
  const random = seededRandom(RANDOM_SEED);
  const employees = buildEmployees(firstNames, lastNames, random);

  let inserted = 0;
  let skipped = 0;

  for (let index = 0; index < employees.length; index += BATCH_SIZE) {
    const batch = employees.slice(index, index + BATCH_SIZE);
    const existingKeys = await findExistingEmployeeKeys(
      batch.map((employee) => employee.employeeCode),
      batch.map((employee) => employee.email),
    );
    const missingEmployees = batch.filter(
      (employee) =>
        !existingKeys.employeeCodes.has(employee.employeeCode) &&
        !existingKeys.emails.has(employee.email),
    );

    skipped += batch.length - missingEmployees.length;

    if (missingEmployees.length === 0) {
      continue;
    }

    const result = await prisma.employee.createMany({
      data: missingEmployees,
    });

    inserted += result.count;
  }

  console.log(
    `Seed complete: ${inserted} inserted, ${skipped} already present, ${EMPLOYEE_COUNT} total candidates.`,
  );
}

function buildEmployees(
  firstNames: string[],
  lastNames: string[],
  random: () => number,
) {
  const employees: Prisma.EmployeeCreateManyInput[] = [];

  for (let index = 1; index <= EMPLOYEE_COUNT; index += 1) {
    const department = pick(departments, random);
    const firstName = pick(firstNames, random);
    const lastName = pick(lastNames, random);
    const country = pick(countries, random);
    const employeeCode = `EMP${index.toString().padStart(5, '0')}`;
    const role = pick(rolesByDepartment[department], random);
    const status = weightedPick(
      [
        [EmployeeStatus.ACTIVE, 0.88],
        [EmployeeStatus.INACTIVE, 0.08],
        [EmployeeStatus.TERMINATED, 0.04],
      ],
      random,
    );

    employees.push({
      employeeCode,
      firstName,
      lastName,
      email: buildEmail(firstName, lastName, index),
      phone: buildPhone(index),
      department,
      role,
      employmentType: weightedPick(
        [
          [EmploymentType.FULL_TIME, 0.82],
          [EmploymentType.CONTRACT, 0.1],
          [EmploymentType.PART_TIME, 0.05],
          [EmploymentType.INTERN, 0.03],
        ],
        random,
      ),
      status,
      joiningDate: randomDate(
        new Date('2015-01-01T00:00:00.000Z'),
        new Date('2026-05-01T00:00:00.000Z'),
        random,
      ),
      location: pick(locationsByCountry[country], random),
      country,
      annualSalaryCents: randomSalaryCents(department, random),
      currency: 'INR',
    });
  }

  return employees;
}

async function findExistingEmployeeKeys(
  employeeCodes: string[],
  emails: string[],
) {
  const existingEmployees = await prisma.employee.findMany({
    where: {
      OR: [
        {
          employeeCode: {
            in: employeeCodes,
          },
        },
        {
          email: {
            in: emails,
          },
        },
      ],
    },
    select: {
      employeeCode: true,
      email: true,
    },
  });

  return {
    employeeCodes: new Set(
      existingEmployees.map((employee) => employee.employeeCode),
    ),
    emails: new Set(existingEmployees.map((employee) => employee.email)),
  };
}

function readLines(fileName: string) {
  const filePath = join(__dirname, 'seed-data', fileName);

  return readFileSync(filePath, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function seededRandom(seed: number) {
  let state = seed >>> 0;

  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function pick<T>(items: T[], random: () => number) {
  return items[Math.floor(random() * items.length)];
}

function weightedPick<T>(items: Array<[T, number]>, random: () => number) {
  const roll = random();
  let cumulativeWeight = 0;

  for (const [value, weight] of items) {
    cumulativeWeight += weight;
    if (roll <= cumulativeWeight) {
      return value;
    }
  }

  return items[items.length - 1][0];
}

function randomDate(start: Date, end: Date, random: () => number) {
  const timestamp =
    start.getTime() + random() * (end.getTime() - start.getTime());

  return new Date(timestamp);
}

function randomSalaryCents(department: Department, random: () => number) {
  const [minimum, maximum] = salaryRangesByDepartment[department];
  const salary = Math.round(minimum + random() * (maximum - minimum));
  const roundedSalary = Math.round(salary / 10_000) * 10_000;

  return roundedSalary * 100;
}

function buildEmail(firstName: string, lastName: string, index: number) {
  return `${slug(firstName)}.${slug(lastName)}.${index}@example.com`;
}

function buildPhone(index: number) {
  return `+91${(7_000_000_000 + index).toString()}`;
}

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
