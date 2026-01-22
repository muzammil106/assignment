import {
  Injectable,
  Inject,
  BadRequestException,
  OnModuleInit,
} from '@nestjs/common';
import Redis from 'ioredis';
import { CancelDto, GetCartDto, ReserveDto } from './dto';

@Injectable()
export class CartService implements OnModuleInit {
  constructor(@Inject('REDIS_CLIENT') private readonly redis: Redis) {}

  async onModuleInit() {
    try {
      const sub = new Redis({
        host: this.redis.options.host,
        port: this.redis.options.port,
      });

      await sub.config('SET', 'notify-keyspace-events', 'Ex');
      await sub.subscribe('__keyevent@0__:expired');

      sub.on('message', async (channel, message) => {
        if (message.startsWith('shadow:reservation:')) {
          const keyParts = message.split(':');
          const userId = keyParts[2];
          const sku = keyParts[3];
          await this.handleExpiry(userId, sku);
        }
      });
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  async handleExpiry(userId: string, sku: string) {
    try {
      const reservationKey = `reservation:${userId}:${sku}`;
      const qty = await this.redis.get(reservationKey);

      if (qty) {
        await this.redis.incrby(`stock:${sku}`, parseInt(qty));
        await this.redis.del(reservationKey);
        console.log(`Auto-released stock for ${sku} reserved by ${userId}`);
      }
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  async addToCart(body: ReserveDto) {
    try {
      const { userId, sku, quantity } = body;
      if (quantity <= 0)
        throw new BadRequestException('Quantity must be positive');

      const script = `
      local stock = tonumber(redis.call('get', KEYS[1]) or 0)
      local qty = tonumber(ARGV[1])
      
      if stock >= qty then
        redis.call('decrby', KEYS[1], qty)
        -- Overwrite or Increment? 
        -- If we overwrite, we might lose previous qty if doing multiple adds. 
        -- But Shadow Key simplification: let's assume one cart item per SKU.
        -- If exists, we should probably add. But for this MVP let's set/reset.
        
        local current = tonumber(redis.call('get', KEYS[2]) or 0)
        redis.call('set', KEYS[2], current + qty) 
        redis.call('setex', KEYS[3], ARGV[2], 1)
        return 1
      else
        return 0
      end
    `;

      const result = await this.redis.eval(
        script,
        3,
        `stock:${sku}`,
        `reservation:${userId}:${sku}`,
        `shadow:reservation:${userId}:${sku}`,
        quantity,
        600,
      );

      if (result === 0) {
        throw new BadRequestException(
          'Insufficient stock or product unavailable',
        );
      }

      return { message: 'Reserved successfully', sku, quantity };
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  async cancelReservation(body: CancelDto) {
    try {
      const { sku, userId } = body;
      const script = `
      local reserved = tonumber(redis.call('get', KEYS[2]) or 0)
      if reserved > 0 then
        redis.call('incrby', KEYS[1], reserved)
        redis.call('del', KEYS[2])
        redis.call('del', KEYS[3])
        return 1
      else
        return 0
      end
    `;

      const result = await this.redis.eval(
        script,
        3,
        `stock:${sku}`,
        `reservation:${userId}:${sku}`,
        `shadow:reservation:${userId}:${sku}`,
      );

      if (result === 0) {
        return { message: 'No active reservation found to cancel' };
      }

      return { message: 'Reservation cancelled and stock released' };
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  async getCart(userId) {
    try {
      const keys = await this.redis.keys(`reservation:${userId}:*`);
      const cart: { sku: string; quantity: number }[] = [];
      for (const key of keys) {
        const sku = key.split(':').pop();
        const qty = await this.redis.get(key);
        if (sku && qty) {
          cart.push({ sku, quantity: parseInt(qty) });
        }
      }
      return cart;
    } catch (error) {
      console.log(error);
      throw error;
    }
  }
}
