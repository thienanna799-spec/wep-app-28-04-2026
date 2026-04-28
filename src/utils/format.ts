import { format } from 'date-fns';

export const formatCurrency = (amount: number) => {
  return amount.toLocaleString() + ' đ';
};

export const formatDate = (date: Date | string | any) => {
  if (!date) return '...';
  try {
    const d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return '...';
    return format(d, 'dd/MM/yyyy');
  } catch {
    return '...';
  }
};

export const formatDateTime = (date: Date | string | any) => {
  if (!date) return '...';
  try {
    const d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return '...';
    return format(d, 'dd/MM/yyyy HH:mm');
  } catch {
    return '...';
  }
};

export const getInitials = (name: string) => {
  if (!name) return '';
  return name.split(' ').map(n => n[0]).join('').toUpperCase();
};
