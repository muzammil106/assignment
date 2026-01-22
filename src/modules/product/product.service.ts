import { Injectable, Inject, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import Redis from 'ioredis';
import { Product, ProductDocument } from './schemas/product.schema';
import { CreateProductDto } from './dto';

@Injectable()
export class ProductService {
  constructor(
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
    @Inject('REDIS_CLIENT') private readonly redis: Redis,
  ) {}

  async createProduct(dto: CreateProductDto) {
    try {
      const existing = await this.productModel.findOne({ sku: dto.sku });
      if (existing) {
        throw new BadRequestException('Product with this SKU already exists');
      }

      const product = new this.productModel({
        sku: dto.sku,
        title: dto.title,
        price: dto.price,
        totalStock: dto.stock,
      });

      await product.save();

      await this.redis.set(`stock:${dto.sku}`, dto.stock);

      return product;
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  async getAllProducts() {
    try {
      return this.productModel.find().exec();
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  async getProduct(sku: string) {
    try {
      const product = await this.productModel.findOne({ sku });
      const availableRedisStock = await this.redis.get(`stock:${sku}`);

      return {
        ...product?.toObject(),
        realTimeAvailableStock: availableRedisStock
          ? parseInt(availableRedisStock)
          : 0,
      };
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  async decreaseDatabaseStock(sku: string, quantity: number) {
    try {
      return this.productModel.findOneAndUpdate(
        { sku },
        { $inc: { totalStock: -quantity } },
        { new: true },
      );
    } catch (error) {
      console.log(error);
      throw error;
    }
  }
}
