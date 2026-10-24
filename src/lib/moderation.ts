// Keep in sync with functions/src/moderation.ts, which enforces the same rules server side.

export type ModerationIssue = { code: string; message: string };

const RULES: { code: string; pattern: RegExp; message: string }[] = [
  {
    code: 'phone',
    pattern: /(\+44\s?7\d{3}|\b07\d{3})[\s-]?\d{3}[\s-]?\d{3}\b/,
    message: 'Remove phone numbers. Contact details are not allowed in public posts.',
  },
  {
    code: 'email',
    pattern: /[\w.+-]+@[\w-]+\.[\w.]+/,
    message: 'Remove email addresses. Contact details are not allowed in public posts.',
  },
  {
    code: 'plate',
    pattern: /\b[A-Z]{2}\d{2}\s?[A-Z]{3}\b/i,
    message: 'Remove number plates. Describe the vehicle instead (colour, type).',
  },
  {
    code: 'named_person',
    pattern: /\b([Mm]rs?|[Mm]s|[Mm]iss|[Dd]r)\.?\s+[A-Z][a-z]+/,
    message: 'Do not name individuals. Describe what happened, not who you think did it.',
  },
  {
    code: 'address_accusation',
    pattern: /\b(lives|living|staying)\s+(at|in)\s+(no\.?|number)?\s*\d+/i,
    message: 'Do not point to where a person lives. Report the issue, not the household.',
  },
  {
    code: 'handle',
    pattern: /(^|\s)@[a-z0-9_.]{3,}/i,
    message: 'Do not tag or name social media accounts.',
  },
];

export const MAX_TEXT_LENGTH = 1000;

export function checkText(text: string): ModerationIssue[] {
  const issues: ModerationIssue[] = [];
  if (text.trim().length === 0) {
    issues.push({ code: 'empty', message: 'Write something first.' });
  }
  if (text.length > MAX_TEXT_LENGTH) {
    issues.push({ code: 'too_long', message: `Keep it under ${MAX_TEXT_LENGTH} characters.` });
  }
  for (const rule of RULES) {
    if (rule.pattern.test(text)) issues.push({ code: rule.code, message: rule.message });
  }
  return issues;
}

export const COMMUNITY_GUIDELINES = [
  'Report issues, not people. Never name, tag or describe identifiable individuals.',
  'No phone numbers, emails, number plates or house numbers in posts.',
  'Faces and number plates in photos are blurred automatically before anyone sees them.',
  'Be kind. No harassment, hate speech or assumptions based on how someone looks.',
  'In an emergency call 999. For non-emergency police matters call 101.',
];
