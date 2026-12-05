// Mirrors CATEGORY_INFO in the app (src/lib/categories.ts).
export const CATEGORY_LABEL: Record<string, string> = {
  crime: 'Crime',
  asb: 'Antisocial behaviour',
  litter: 'Litter',
  pothole: 'Road issue',
  other: 'Issue',
};

export const CATEGORY_PLURAL: Record<string, [string, string]> = {
  crime: ['crime', 'crimes'],
  asb: ['antisocial behaviour report', 'antisocial behaviour reports'],
  litter: ['litter report', 'litter reports'],
  pothole: ['road issue', 'road issues'],
  other: ['other issue', 'other issues'],
};
