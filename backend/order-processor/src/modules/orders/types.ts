export interface OrderCreatedEvent {
  id: string;
  customerId: string;
  amount: number;
  payload: string;
  ts: number;
}
