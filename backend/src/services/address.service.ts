import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AddressService {
  constructor(private readonly prisma: PrismaService) {}

  async getProvinces() {
    return await this.prisma.province.findMany({
      orderBy: {
        name: 'asc',
      },
    });
  }

  async getWards(provinceCode: string) {
    return await this.prisma.ward.findMany({
      where: {
        province_code: provinceCode,
      },
      orderBy: {
        name: 'asc',
      },
    });
  }
}
