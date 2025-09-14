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
import { CartService } from './cart.service';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { Request } from 'express';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Post('add')
  async addToCart(@Body() addToCartDto: AddToCartDto, @Req() req: Request) {
    const userId = req.user['sub'];
    return this.cartService.addToCart(userId, addToCartDto);
  }

  @Get()
  async getCart(@Req() req: Request) {
    const userId = req.user['sub'];
    return this.cartService.getCart(userId);
  }

  @Get('count')
  async getCartItemCount(@Req() req: Request) {
    const userId = req.user['sub'];
    return this.cartService.getCartItemCount(userId);
  }

  @Get('validate')
  async validateCartStock(@Req() req: Request) {
    const userId = req.user['sub'];
    return this.cartService.validateCartStock(userId);
  }

  @Patch(':productId')
  async updateCartItem(
    @Param('productId') productId: string,
    @Body() updateCartItemDto: UpdateCartItemDto,
    @Req() req: Request,
  ) {
    const userId = req.user['sub'];
    return this.cartService.updateCartItem(userId, productId, updateCartItemDto);
  }

  @Delete(':productId')
  async removeFromCart(@Param('productId') productId: string, @Req() req: Request) {
    const userId = req.user['sub'];
    return this.cartService.removeFromCart(userId, productId);
  }

  @Delete()
  async clearCart(@Req() req: Request) {
    const userId = req.user['sub'];
    return this.cartService.clearCart(userId);
  }
}
