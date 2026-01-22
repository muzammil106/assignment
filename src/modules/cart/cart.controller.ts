import { Controller, Post, Delete, Get, Body, Param } from '@nestjs/common';
import { CartService } from './cart.service';
import { CancelDto, GetCartDto, ReserveDto } from './dto';

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Post('reserve')
  async reserve(@Body() body: ReserveDto) {
    return this.cartService.addToCart(body);
  }

  @Delete('cancel')
  async cancel(@Body() body: CancelDto) {
    return this.cartService.cancelReservation(body);
  }

  @Get(':userId')
  async getCart(@Param('userId') userId: string) {
    return this.cartService.getCart(userId);
  }
}
