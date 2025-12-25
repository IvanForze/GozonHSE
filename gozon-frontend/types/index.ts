export enum OrderStatus {
  New = 1,
  Finished = 2,
  Cancelled = 3
}
export interface Order {
  id: string;
  userId: string;
  amount: number;
  status: OrderStatus;
}

export interface Account {
  userId: string;
  balance: number;
}

export interface NotificationData {
    orderId: string;
    status: OrderStatus;
    message: string;
    timestamp: string;
}