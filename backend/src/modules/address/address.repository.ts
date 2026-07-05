import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AddressRepository {
  constructor(private prisma: PrismaService) {}

  async getAddressByStudentId(studentId: number) {
    return this.prisma.address.findUnique({
      where: { student_id: studentId },
      include: { province: true, ward: true },
    });
  }

  async getAllProvinces() {
    return this.prisma.province.findMany({
      orderBy: { code: 'asc' },
    });
  }

  async getAllWards() {
    return this.prisma.ward.findMany({
      include: { province: true },
      orderBy: { code: 'asc' },
    });
  }

  async getProvincesOrderedByName() {
    return this.prisma.province.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async getWardsByProvinceCode(provinceCode: string) {
    return this.prisma.ward.findMany({
      where: { province_code: provinceCode },
      orderBy: { name: 'asc' },
    });
  }

  async findProvinceByCode(code: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.province.findUnique({ where: { code } });
  }

  async findWardByCode(code: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.ward.findUnique({ where: { code } });
  }
}
