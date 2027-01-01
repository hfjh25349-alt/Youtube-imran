import {
  MONETIZATION_THRESHOLDS,
  Reaction,
  Subscription,
  UserChannel,
  VideoComment,
  VideoItem,
  WalletTransaction,
} from '../types';

export interface DatabaseSnapshot {
  users: UserChannel[];
  videos: VideoItem[];
  comments: VideoComment[];
  subscriptions: Subscription[];
  reactions: Reaction[];
  transactions: WalletTransaction[];
}

export function computeMonetizationStatus(
  channel: UserChannel
): UserChannel['monetizationStatus'] {
  if (channel.monetizationStatus === 'monetized') return 'monetized';
  const meetsSubs = channel.subscribersCount >= MONETIZATION_THRESHOLDS.subscribers;
  const meetsWatch = channel.watchTimeSeconds >= MONETIZATION_THRESHOLDS.watchSeconds;
  return meetsSubs && meetsWatch ? 'eligible' : 'not_eligible';
}
