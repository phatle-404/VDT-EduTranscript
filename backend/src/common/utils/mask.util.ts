export function maskPhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  if (phone.length < 6) return '***';
  return phone.slice(0, 3) + '***' + phone.slice(-4);
}
