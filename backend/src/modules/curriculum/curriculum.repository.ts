import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class CurriculumRepository {
  constructor(private prisma: PrismaService) {}

  async findAcademicYears() {
    return this.prisma.academicYear.findMany({
      select: { id: true, name: true, start_year: true, end_year: true },
      orderBy: { start_year: 'desc' },
    });
  }

  async findSemesters() {
    return this.prisma.semester.findMany({
      select: { id: true, name: true },
      orderBy: { id: 'asc' },
    });
  }
}
