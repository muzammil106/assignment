import {
  Injectable,
  Inject,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import Redis from 'ioredis';
import { Order, OrderDocument } from './schemas/order.schema';
import { ProductService } from '../product/product.service';
import { CheckOutDto } from './dto';

@Injectable()
export class OrderService {
  constructor(
    @InjectModel(Order.name) private orderModel: Model<OrderDocument>,
    private readonly productService: ProductService,
    @Inject('REDIS_CLIENT') private readonly redis: Redis,
  ) {}

  async checkout(body: CheckOutDto) {
    try {
      const { userId } = body;
      const pattern = `reservation:${userId}:*`;
      const keys = await this.redis.keys(pattern);

      if (keys.length === 0) {
        throw new BadRequestException('Cart is empty or reservation expired');
      }

      const orderItems: { sku: string; quantity: number; price: number }[] = [];
      let totalAmount = 0;

      for (const key of keys) {
        const sku = key.split(':').pop();
        if (!sku) continue;

        const qtyStr = await this.redis.get(key);
        if (!qtyStr) continue;

        const quantity = parseInt(qtyStr);

        const product = await this.productService.getProduct(sku);
        if (!product) {
          throw new NotFoundException(`Product ${sku} not found`);
        }

        const price = product.price ?? 0;

        orderItems.push({
          sku,
          quantity,
          price,
        });

        totalAmount += price * quantity;
      }

      if (orderItems.length === 0) {
        throw new BadRequestException('No valid items to checkout');
      }

      const order = new this.orderModel({
        userId,
        items: orderItems,
        totalAmount,
        status: 'COMPLETED',
      });
      await order.save();

      for (const item of orderItems) {
        await this.productService.decreaseDatabaseStock(
          item.sku,
          item.quantity,
        );

        await this.redis.del(`reservation:${userId}:${item.sku}`);
        await this.redis.del(`shadow:reservation:${userId}:${item.sku}`);
      }

      return order;
    } catch (error) {
      console.log(error);
      throw error;
    }
  }
}
