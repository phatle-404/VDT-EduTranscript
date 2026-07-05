import { Injectable, Logger } from '@nestjs/common';
import { CurriculumRepository } from '../../repositories';
import { AcademicYearResponseDto, SemesterResponseDto } from '../../dtos';

@Injectable()
export class CurriculumService {
  private readonly logger = new Logger(CurriculumService.name);

  constructor(private readonly curriculumRepository: CurriculumRepository) {}

  async getAcademicYears(): Promise<AcademicYearResponseDto[]> {
    this.logger.log('[AUDIT] getAcademicYears requested');
    return this.curriculumRepository.findAcademicYears();
  }

  async getSemesters(): Promise<SemesterResponseDto[]> {
    this.logger.log('[AUDIT] getSemesters requested');
    return this.curriculumRepository.findSemesters();
  }
}
