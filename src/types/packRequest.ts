export interface PackRequest {
  id?: string;
  userId: string;
  suggestion: string;
  email?: string;
  platform: 'ios' | 'android';
  createdAt: Date;
}
