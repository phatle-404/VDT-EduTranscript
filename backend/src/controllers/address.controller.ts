import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AddressService } from '../services/address.service';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('Addresses')
@Controller('addresses')
export class AddressController {
  constructor(private readonly addressService: AddressService) {}

  @Public()
  @Get('provinces')
  @ApiOperation({ summary: 'Lấy danh sách Tỉnh/Thành phố' })
  async getProvinces() {
    const provinces = await this.addressService.getProvinces();
    return { provinces };
  }

  @Public()
  @Get('provinces/:code/wards')
  @ApiOperation({ summary: 'Lấy danh sách Phường/Xã theo mã Tỉnh/Thành phố' })
  async getWards(@Param('code') code: string) {
    const wards = await this.addressService.getWards(code);
    return { wards };
  }
}
