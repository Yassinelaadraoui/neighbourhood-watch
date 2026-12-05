// Keep in sync with src/lib/moderation.ts in the app, which warns users before they post.

export type ModerationIssue = { code: string; message: string };

const RULES: { code: string; pattern: RegExp; message: string }[] = [
  { code: 'phone', pattern: /(\+44\s?7\d{3}|\b07\d{3})[\s-]?\d{3}[\s-]?\d{3}\b/, message: 'Contains a phone number' },
  { code: 'email', pattern: /[\w.+-]+@[\w-]+\.[\w.]+/, message: 'Contains an email address' },
  { code: 'plate', pattern: /\b[A-Z]{2}\d{2}\s?[A-Z]{3}\b/i, message: 'Contains a number plate' },
  { code: 'named_person', pattern: /\b([Mm]rs?|[Mm]s|[Mm]iss|[Dd]r)\.?\s+[A-Z][a-z]+/, message: 'Names an individual' },
  {
    code: 'address_accusation',
    pattern: /\b(lives|living|staying)\s+(at|in)\s+(no\.?|number)?\s*\d+/i,
    message: 'Points to where someone lives',
  },
  { code: 'handle', pattern: /(^|\s)@[a-z0-9_.]{3,}/i, message: 'Tags a social media account' },
];

export function checkText(text: string): ModerationIssue[] {
  return RULES.filter((rule) => rule.pattern.test(text)).map(({ code, message }) => ({ code, message }));
}

/** Items hide themselves for review once this many different residents flag them. */
export const FLAG_HIDE_THRESHOLD = 3;

export function shouldAutoHide(flagCount: number, moderation: string) {
  // A moderator already approved it; further flags stay visible in the count but don't re-hide.
  return flagCount >= FLAG_HIDE_THRESHOLD && moderation === 'ok';
}
