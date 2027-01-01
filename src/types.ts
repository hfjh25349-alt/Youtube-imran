export type VideoCategory =
  | 'All'
  | 'Tech'
  | 'Gaming'
  | 'Music'
  | 'Comedy'
  | 'Vlogs'
  | 'Cooking'
  | 'Education'
  | 'Fitness';

export type VideoType = 'video' | 'short';

export type MonetizationStatus = 'not_eligible' | 'eligible' | 'monetized';

export type AppView =
  | 'home'
  | 'shorts'
  | 'subscriptions'
  | 'profile'
  | 'watch'
  | 'channel';

export interface UserChannel {
  id: string;
  name: string;
  handle: string;
  email: string;
  passwordHash: string;
  bio: string;
  avatarUrl: string; // image path, dataURL, or empty for monogram
  avatarColor: string;
  bannerGradient: string;
  subscribersCount: number;
  watchTimeSeconds: number; // 2000 hours = 7,200,000 seconds
  monetizationStatus: MonetizationStatus;
  monetizedAt?: number;
  walletBalance: number; // in INR (₹)
  totalEarned: number; // in INR (₹)
  isVerified: boolean;
  createdAt: number;
}

export interface VideoItem {
  id: string;
  channelId: string;
  title: string;
  description: string;
  category: Exclude<VideoCategory, 'All'>;
  type: VideoType;
  durationSeconds: number;
  views: number;
  likes: number;
  dislikes: number;
  watchTimeSeconds: number;
  adRevenue: number; // in INR (₹)
  thumbnailUrl: string; // generated path, dataURL, or fallback key
  hasThumbnailBlob?: boolean;
  hasVideoBlob?: boolean;
  videoUrl?: string; // optional external mp4 url
  isSample?: boolean;
  accentGradient: string; // used for stylish fallback/sample playback scene
  createdAt: number;
}

export interface VideoComment {
  id: string;
  videoId: string;
  userId: string;
  text: string;
  likes: number;
  createdAt: number;
}

export interface Subscription {
  id: string; // `${subscriberId}_${channelId}`
  subscriberId: string;
  channelId: string;
  createdAt: number;
}

export interface Reaction {
  id: string; // `${userId}_${videoId}`
  userId: string;
  videoId: string;
  type: 'like' | 'dislike';
}

export interface WalletTransaction {
  id: string;
  channelId: string;
  type: 'ad_revenue' | 'withdrawal';
  amount: number; // INR
  title: string;
  method?: string; // e.g., UPI / Bank / PayPal
  accountDetail?: string;
  status: 'completed' | 'processing';
  createdAt: number;
}

export const MONETIZATION_THRESHOLDS = {
  subscribers: 500,
  watchHours: 2000,
  watchSeconds: 2000 * 3600, // 7,200,000 seconds
  minWithdrawalInr: 500,
  adImpressionPayoutInr: 1.8, // Realistic INR payout per ad view for demo experience
};

export const CATEGORIES: { id: VideoCategory; label: string }[] = [
  { id: 'All', label: 'सभी (All)' },
  { id: 'Tech', label: 'Tech' },
  { id: 'Gaming', label: 'Gaming' },
  { id: 'Music', label: 'Music' },
  { id: 'Comedy', label: 'Comedy' },
  { id: 'Vlogs', label: 'Vlogs' },
  { id: 'Cooking', label: 'Cooking' },
  { id: 'Education', label: 'Education' },
  { id: 'Fitness', label: 'Fitness' },
];
