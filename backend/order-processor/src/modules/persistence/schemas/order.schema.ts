import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type OrderDocument = HydratedDocument<Order>;

@Schema({ collection: 'orders', timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' } })
export class Order {
  @Prop({ required: true, unique: true })
  id: string;

  @Prop()
  customerId: string;

  @Prop()
  amount: number;

  @Prop()
  payload: string;

  @Prop()
  ts: number;

  @Prop({ default: null })
  processedAt?: Date;
}

export const OrderSchema = SchemaFactory.createForClass(Order);
OrderSchema.index({ id: 1 }, { unique: true });
