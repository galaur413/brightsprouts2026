export const validateEmail = (email: string): string | null => {
  if (!email.trim()) return 'Email is required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Invalid email format';
  return null;
};

export const validatePassword = (password: string): string | null => {
  if (!password) return 'Password is required';
  if (password.length < 8) return 'Password must be at least 8 characters';
  return null;
};

export const validateDisplayName = (name: string): string | null => {
  if (!name.trim()) return 'Display name is required';
  if (name.trim().length < 2)
    return 'Display name must be at least 2 characters';
  if (name.trim().length > 50)
    return 'Display name must be less than 50 characters';
  return null;
};
