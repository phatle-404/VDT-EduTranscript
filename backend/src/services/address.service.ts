import { Injectable } from '@nestjs/common';
import { AddressRepository } from '../repositories/address.repository';

@Injectable()
export class AddressService {
  constructor(private readonly addressRepository: AddressRepository) {}

  async getProvinces() {
    return this.addressRepository.getProvincesOrderedByName();
  }

  async getWards(provinceCode: string) {
    return this.addressRepository.getWardsByProvinceCode(provinceCode);
  }
}
