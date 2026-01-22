import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type OrderDocument = Order & Document;

@Schema()
export class OrderItem {
    @Prop({ required: true })
    sku: string;

    @Prop({ required: true })
    quantity: number;

    @Prop({ required: true })
    price: number;
}
const OrderItemSchema = SchemaFactory.createForClass(OrderItem);

@Schema({ timestamps: true })
export class Order {
    @Prop({ required: true })
    userId: string;

    @Prop({ type: [OrderItemSchema], default: [] })
    items: OrderItem[];

    @Prop({ required: true })
    totalAmount: number;

    @Prop({ default: 'COMPLETED' })
    status: string;
}

export const OrderSchema = SchemaFactory.createForClass(Order);
