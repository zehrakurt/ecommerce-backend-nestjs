import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
} from '@nestjs/common';
import { AddressesService } from './addresses.service';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { Request } from 'express';

@Controller('addresses')
@UseGuards(JwtAuthGuard)
export class AddressesController {
  constructor(private readonly addressesService: AddressesService) {}

  @Post()
  async create(@Body() createAddressDto: CreateAddressDto, @Req() req: Request) {
    const userId = req.user['sub'];
    return this.addressesService.create(userId, createAddressDto);
  }

  @Get()
  async findAll(@Req() req: Request) {
    const userId = req.user['sub'];
    return this.addressesService.findAllByUser(userId);
  }

  @Get('default')
  async getDefaultAddress(@Req() req: Request) {
    const userId = req.user['sub'];
    return this.addressesService.getDefaultAddress(userId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Req() req: Request) {
    const userId = req.user['sub'];
    return this.addressesService.findOne(id, userId);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateAddressDto: UpdateAddressDto,
    @Req() req: Request,
  ) {
    const userId = req.user['sub'];
    return this.addressesService.update(id, userId, updateAddressDto);
  }

  @Patch(':id/set-default')
  async setAsDefault(@Param('id') id: string, @Req() req: Request) {
    const userId = req.user['sub'];
    return this.addressesService.setAsDefault(id, userId);
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req: Request) {
    const userId = req.user['sub'];
    return this.addressesService.remove(id, userId);
  }
}
