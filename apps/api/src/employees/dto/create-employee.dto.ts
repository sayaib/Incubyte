import { Department, EmployeeStatus, EmploymentType } from '@prisma/client';
import {
  IsDateString,
  IsDecimal,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';

export class CreateEmployeeDto {
  @IsString()
  @IsNotEmpty()
  @Length(3, 30)
  employeeCode: string;

  @IsString()
  @IsNotEmpty()
  @Length(1, 80)
  firstName: string;

  @IsString()
  @IsNotEmpty()
  @Length(1, 80)
  lastName: string;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  @Length(7, 20)
  phone?: string;

  @IsEnum(Department)
  department: Department;

  @IsString()
  @IsNotEmpty()
  @Length(2, 80)
  role: string;

  @IsEnum(EmploymentType)
  employmentType: EmploymentType;

  @IsOptional()
  @IsEnum(EmployeeStatus)
  status?: EmployeeStatus;

  @IsDateString()
  joiningDate: string;

  @IsOptional()
  @IsString()
  @Length(2, 100)
  location?: string;

  @IsString()
  @IsNotEmpty()
  @Length(2, 80)
  country: string;

  @IsDecimal({ decimal_digits: '0,2' })
  @Matches(/^\d+(\.\d{1,2})?$/)
  baseSalary: string;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;
}
