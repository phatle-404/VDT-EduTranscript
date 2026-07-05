import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { GetAdminSubjectsQueryDto } from './dto/admin-subject.dto';

@Injectable()
export class AdminSubjectRepository {
  constructor(private prisma: PrismaService) {}

  async findSubjectsWithFilter(query: GetAdminSubjectsQueryDto) {
    const {
      page_no = 1,
      page_size = 20,
      search,
      evaluation_type,
      subject_type,
      sort_by = 'name',
      sort_order = 'asc',
    } = query;

    const where: Prisma.SubjectWhereInput = {
      ...(evaluation_type && { evaluation_type }),
      ...(subject_type && { subject_type }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { subject_code: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const orderBy: Prisma.SubjectOrderByWithRelationInput =
      sort_by === 'subject_code'
        ? { subject_code: sort_order as Prisma.SortOrder }
        : { name: sort_order as Prisma.SortOrder };

    const skip = (page_no - 1) * page_size;

    const [subjects, total] = await Promise.all([
      this.prisma.subject.findMany({
        where,
        orderBy,
        skip,
        take: page_size,
        select: {
          id: true,
          subject_code: true,
          name: true,
          evaluation_type: true,
          subject_type: true,
          frequent_score_count: true,
          grade_levels: true,
        },
      }),
      this.prisma.subject.count({ where }),
    ]);

    return { subjects, total };
  }

  async countSummary() {
    const base = {} as Prisma.SubjectWhereInput;
    const [total_all, total_score, total_remark, total_core, total_secondary] =
      await Promise.all([
        this.prisma.subject.count({ where: base }),
        this.prisma.subject.count({
          where: { ...base, evaluation_type: 'SCORE' },
        }),
        this.prisma.subject.count({
          where: { ...base, evaluation_type: 'REMARK' },
        }),
        this.prisma.subject.count({ where: { ...base, subject_type: 'CORE' } }),
        this.prisma.subject.count({
          where: { ...base, subject_type: 'SECONDARY' },
        }),
      ]);
    return {
      total_all,
      total_score,
      total_remark,
      total_core,
      total_secondary,
    };
  }

  async findSubjectById(id: number) {
    return this.prisma.subject.findUnique({ where: { id } });
  }

  async findSubjectByCode(subjectCode: string) {
    return this.prisma.subject.findUnique({
      where: { subject_code: subjectCode },
    });
  }

  async createSubject(data: Prisma.SubjectCreateInput) {
    return this.prisma.subject.create({ data });
  }

  async updateSubject(id: number, data: Prisma.SubjectUpdateInput) {
    return this.prisma.subject.update({ where: { id }, data });
  }

  async deleteSubject(id: number) {
    return this.prisma.subject.delete({ where: { id } });
  }

  async countSchoolYearSubjectBySubject(subjectId: number) {
    return this.prisma.schoolYearSubject.count({
      where: { subject_id: subjectId },
    });
  }

  async countSubjectAssignmentBySubject(subjectId: number) {
    return this.prisma.subjectAssignment.count({
      where: { subject_id: subjectId },
    });
  }

  async countTeacherSubjectBySubject(subjectId: number) {
    return this.prisma.teacherSubject.count({
      where: { subject_id: subjectId },
    });
  }
}
