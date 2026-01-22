import { Controller, Post, Body } from '@nestjs/common';
import { OrderService } from './order.service';
import { CheckOutDto } from './dto';

@Controller('checkout')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  async checkout(@Body() body: CheckOutDto) {
    return this.orderService.checkout(body);
  }
}
