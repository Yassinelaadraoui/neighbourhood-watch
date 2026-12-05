import type { Timestamp } from 'firebase/firestore';

import type { Category, ReportStatus } from '@/lib/categories';

export type Role = 'member' | 'moderator';
export type ModerationState = 'ok' | 'pending' | 'approved' | 'removed';

export type UserProfile = {
  displayName: string;
  /** Set once the neighbourhood location check has passed. */
  verifiedAt: Timestamp | null;
  homeLat: number;
  homeLng: number;
  homeGeohash: string;
  /** Precision-5 geohash (~5km cell) used to scope the feed. */
  area: string;
  areaName: string;
  alertRadiusM: number;
  alertCategories: Category[];
  digestEnabled: boolean;
  pushTokens: string[];
  role: Role;
  createdAt: Timestamp;
};

export type Report = {
  id: string;
  category: Category;
  description: string;
  lat: number;
  lng: number;
  geohash: string;
  area: string;
  /** Storage path of the original upload, cleared once the blurred copy is ready. */
  photoPath: string | null;
  photoUrl: string | null;
  status: ReportStatus;
  source: 'resident' | 'police_uk';
  authorId: string | null;
  authorName: string;
  createdAt: Timestamp;
  confirmations: number;
  flagCount: number;
  hidden: boolean;
  moderation: ModerationState;
  moderationReason?: string;
  policeCategory?: string;
  streetName?: string;
};

export type Post = {
  id: string;
  text: string;
  area: string;
  areaName: string;
  photoPath: string | null;
  photoUrl: string | null;
  authorId: string;
  authorName: string;
  createdAt: Timestamp;
  commentCount: number;
  flagCount: number;
  hidden: boolean;
  moderation: ModerationState;
  moderationReason?: string;
};

export type Comment = {
  id: string;
  text: string;
  authorId: string;
  authorName: string;
  createdAt: Timestamp;
  flagCount: number;
  hidden: boolean;
  moderation: ModerationState;
};

export type FlagTarget =
  | { kind: 'report'; id: string }
  | { kind: 'post'; id: string }
  | { kind: 'comment'; postId: string; id: string };
