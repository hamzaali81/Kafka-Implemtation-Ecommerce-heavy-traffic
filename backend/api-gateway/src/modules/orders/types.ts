export interface OrderCreatedEvent {
  id: string;
  customerId: string;
  amount: number;
  payload: string; // arbitrary padding to simulate size
  ts: number;     // producer timestamp (ms)
}
