export const orderStatuses: Record<string, { key: string; tone: string }> = {
  parsing: { key: 'parsing', tone: 'neutral' },
  review: { key: 'review', tone: 'blue' },
  approved: { key: 'confirmed', tone: 'green' },
  exported: { key: 'closed', tone: 'green' },
  rejected: { key: 'cancelled', tone: 'neutral' },
};
