export interface Feedback {
  id?: string;
  userId: string;
  rating: number;
  message: string;
  platform: 'ios' | 'android';
  createdAt: Date;
}
