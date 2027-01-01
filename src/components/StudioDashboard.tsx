import React, { useState } from 'react';
import {
  CheckCircle2,
  Plus,
  Trash2,
  Wallet,
  LogOut,
  Camera,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  Users,
  Eye,
  Play,
  BadgeCheck,
} from 'lucide-react';
import {
  MONETIZATION_THRESHOLDS,
  UserChannel,
  VideoItem,
  WalletTransaction,
} from '../types';
import {
  fileToDataUrl,
  formatCount,
  formatCurrencyInr,
  formatDuration,
  formatRelativeTime,
  formatViews,
  formatWatchHours,
} from '../lib/format';
import { Avatar } from './Avatar';
import { VideoThumbnail } from './VideoThumbnail';

interface StudioDashboardProps {
  user: UserChannel;
  videos: VideoItem[];
  transactions: WalletTransaction[];
  initialTab?: 'overview' | 'earn' | 'settings';
  onOpenUpload: () => void;
  onPlayVideo: (videoId: string) => void;
  onDeleteVideo: (videoId: string) => void;
  onApplyMonetization: () => void;
  onRequestWithdrawal: (amount: number, method: string, accountDetail: string) => void;
  onUpdateProfile: (updates: { name: string; bio: string; avatarUrl: string }) => void;
  onLogout: () => void;
}

export const StudioDashboard: React.FC<StudioDashboardProps> = ({
  user,
  videos,
  transactions,
  initialTab = 'overview',
  onOpenUpload,
  onPlayVideo,
  onDeleteVideo,
  onApplyMonetization,
  onRequestWithdrawal,
  onUpdateProfile,
  onLogout,
}) => {
  const [tab, setTab] = useState<'overview' | 'earn' | 'settings'>(initialTab);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState('UPI');
  const [accountDetail, setAccountDetail] = useState('');
  const [withdrawError, setWithdrawError] = useState('');

  // Settings state
  const [editName, setEditName] = useState(user.name);
  const [editBio, setEditBio] = useState(user.bio);
  const [editAvatar, setEditAvatar] = useState(user.avatarUrl);

  const myVideos = videos.filter((v) => v.channelId === user.id);
  const myTransactions = transactions.filter((t) => t.channelId === user.id);
  const totalViews = myVideos.reduce((sum, v) => sum + v.views, 0);
  const watchHours = formatWatchHours(user.watchTimeSeconds);

  const subsProgress = Math.min(
    100,
    (user.subscribersCount / MONETIZATION_THRESHOLDS.subscribers) * 100
  );
  const watchProgress = Math.min(
    100,
    (watchHours / MONETIZATION_THRESHOLDS.watchHours) * 100
  );

  const meetsSubs = user.subscribersCount >= MONETIZATION_THRESHOLDS.subscribers;
  const meetsWatch = watchHours >= MONETIZATION_THRESHOLDS.watchHours;
  const canApply = meetsSubs && meetsWatch && user.monetizationStatus !== 'monetized';
  const isMonetized = user.monetizationStatus === 'monetized';

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawError('');
    const num = Number(withdrawAmount);
    if (!Number.isFinite(num) || num < MONETIZATION_THRESHOLDS.minWithdrawalInr) {
      setWithdrawError(`न्यूनतम निकासी राशि ₹${MONETIZATION_THRESHOLDS.minWithdrawalInr} है।`);
      return;
    }
    if (num > user.walletBalance) {
      setWithdrawError('आपके वॉलेट में पर्याप्त बैलेंस नहीं है।');
      return;
    }
    if (!accountDetail.trim()) {
      setWithdrawError('कृपया अपना UPI ID या बैंक खाता विवरण दर्ज करें।');
      return;
    }
    onRequestWithdrawal(num, withdrawMethod, accountDetail.trim());
    setWithdrawAmount('');
    setAccountDetail('');
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    onUpdateProfile({
      name: editName.trim(),
      bio: editBio.trim(),
      avatarUrl: editAvatar,
    });
  };

  const handleAvatarChange = async (file: File | null) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return;
    const url = await fileToDataUrl(file);
    setEditAvatar(url);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-5 pb-24 md:pb-12 space-y-6">
      {/* Channel Banner & Identity */}
      <section className="rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414]">
        <div className={`h-28 sm:h-36 bg-gradient-to-r ${user.bannerGradient} relative`} />
        <div className="px-4 sm:px-6 pb-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-8 sm:-mt-10 relative z-10">
            <div className="flex items-end gap-4 min-w-0">
              <div className="ring-4 ring-white dark:ring-[#141414] rounded-full">
                <Avatar
                  name={user.name}
                  src={user.avatarUrl}
                  color={user.avatarColor}
                  size="xl"
                />
              </div>
              <div className="pb-1 min-w-0">
                <h1 className="text-xl sm:text-2xl font-extrabold text-neutral-950 dark:text-white flex items-center gap-1.5 truncate">
                  <span className="truncate">{user.name}</span>
                  {(user.isVerified || isMonetized) && (
                    <BadgeCheck className="w-5 h-5 text-red-600 shrink-0" />
                  )}
                </h1>
                <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 tabular-nums mt-0.5">
                  {user.handle} · {formatCount(user.subscribersCount)} सब्सक्राइबर्स ·{' '}
                  {myVideos.length} वीडियो
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenUpload}
                className="h-9 px-4 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>वीडियो अपलोड</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="h-9 px-3.5 rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" />
                <span>लॉगआउट</span>
              </button>
            </div>
          </div>

          {user.bio && (
            <p className="mt-4 text-sm text-neutral-700 dark:text-neutral-300 max-w-2xl">
              {user.bio}
            </p>
          )}
        </div>
      </section>

      {/* KPI Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
            <Users className="w-4 h-4" />
            <span>सब्सक्राइबर्स</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-neutral-950 dark:text-white font-mono tabular-nums">
            {user.subscribersCount.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
            <Clock className="w-4 h-4" />
            <span>वॉच टाइम (घंटे)</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-neutral-950 dark:text-white font-mono tabular-nums">
            {watchHours.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
            <Eye className="w-4 h-4" />
            <span>कुल व्यूज़</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-neutral-950 dark:text-white font-mono tabular-nums">
            {formatViews(totalViews)}
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
            <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>वॉलेट बैलेंस</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
            {formatCurrencyInr(user.walletBalance)}
          </p>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-neutral-200 dark:border-neutral-800 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setTab('overview')}
          className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'overview'
              ? 'border-red-600 text-neutral-950 dark:text-white'
              : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
          }`}
        >
          मेरे वीडियो ({myVideos.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('earn')}
          className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'earn'
              ? 'border-red-600 text-neutral-950 dark:text-white'
              : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
          }`}
        >
          कमाई / मोनेटाइजेशन (Earn)
        </button>
        <button
          type="button"
          onClick={() => setTab('settings')}
          className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'settings'
              ? 'border-red-600 text-neutral-950 dark:text-white'
              : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
          }`}
        >
          चैनल सेटिंग्स
        </button>
      </div>

      {/* TAB 1: My Videos */}
      {tab === 'overview' && (
        <section>
          {myVideos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 p-10 text-center space-y-3">
              <p className="text-base font-bold text-neutral-900 dark:text-white">
                अभी तक आपने कोई वीडियो अपलोड नहीं किया है
              </p>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                अपना पहला लंबा वीडियो या Short अपलोड करें और 500 सब्सक्राइबर्स व 2,000 घंटे वॉच टाइम का सफ़र शुरू करें।
              </p>
              <button
                type="button"
                onClick={onOpenUpload}
                className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>पहला वीडियो अपलोड करें</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414]">
              <table className="w-full text-sm text-left min-w-[640px]">
                <thead className="border-b border-neutral-200 dark:border-neutral-800 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                  <tr>
                    <th className="py-3 px-4">वीडियो</th>
                    <th className="py-3 px-3">प्रकार</th>
                    <th className="py-3 px-3 text-right">व्यूज़</th>
                    <th className="py-3 px-3 text-right">लाइक्स</th>
                    <th className="py-3 px-3 text-right">वॉच टाइम</th>
                    <th className="py-3 px-3 text-right">कमाई</th>
                    <th className="py-3 px-4 text-right">एक्शन</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                  {myVideos.map((v) => (
                    <tr
                      key={v.id}
                      className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 max-w-xs">
                          <button
                            type="button"
                            onClick={() => onPlayVideo(v.id)}
                            className="relative w-24 aspect-video rounded-lg overflow-hidden bg-neutral-200 dark:bg-neutral-800 shrink-0 cursor-pointer"
                          >
                            <VideoThumbnail video={v} />
                            <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/80 text-white text-[10px] font-mono leading-none">
                              {formatDuration(v.durationSeconds)}
                            </span>
                          </button>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onPlayVideo(v.id)}
                              className="text-left font-semibold text-neutral-900 dark:text-white line-clamp-2 hover:text-red-600 cursor-pointer"
                            >
                              {v.title}
                            </button>
                            <p className="text-[11px] text-neutral-500 mt-0.5">
                              {v.category} · {formatRelativeTime(v.createdAt)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-neutral-600 dark:text-neutral-400">
                        {v.type === 'short' ? 'Short' : 'Video'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">
                        {formatViews(v.views)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">
                        {formatCount(v.likes)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">
                        {formatWatchHours(v.watchTimeSeconds)}h
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatCurrencyInr(v.adRevenue)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onPlayVideo(v.id)}
                            className="p-2 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 cursor-pointer"
                            title="चलाएं"
                            aria-label="Play video"
                          >
                            <Play className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteVideo(v.id)}
                            className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 text-red-600 cursor-pointer"
                            title="हटाएं"
                            aria-label="Delete video"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: Earn / Monetization */}
      {tab === 'earn' && (
        <div className="space-y-6">
          {/* Monetization Eligibility Card */}
          <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] p-5 sm:p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-neutral-950 dark:text-white flex items-center gap-2">
                  <span>YouTube Imran पार्टनर प्रोग्राम</span>
                  {isMonetized && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      सक्रिय (Monetized)
                    </span>
                  )}
                </h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
                  {isMonetized
                    ? 'बधाई हो! आपका चैनल मोनेटाइज़्ड है। अब आपके वीडियो पर विज्ञापन चलते हैं और कमाई सीधे आपके वॉलेट में जुड़ती है।'
                    : 'चैनल मोनेटाइज़ करने के लिए 500 सब्सक्राइबर्स और 2,000 घंटे का वॉच टाइम पूरा करें।'}
                </p>
              </div>

              {canApply && (
                <button
                  type="button"
                  onClick={onApplyMonetization}
                  className="h-11 px-6 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  मोनेटाइजेशन के लिए अप्लाई करें
                </button>
              )}
            </div>

            {/* Live Progress Bars */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
              {/* Subscribers Progress */}
              <div className="space-y-2.5">
                <div className="flex items-end justify-between text-sm">
                  <span className="font-semibold text-neutral-900 dark:text-white">
                    सब्सक्राइबर्स लक्ष्य
                  </span>
                  <span className="font-mono tabular-nums font-bold text-neutral-950 dark:text-white">
                    {user.subscribersCount.toLocaleString('en-IN')}{' '}
                    <span className="text-neutral-500 font-normal">
                      / {MONETIZATION_THRESHOLDS.subscribers}
                    </span>
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      meetsSubs ? 'bg-emerald-600' : 'bg-red-600'
                    }`}
                    style={{ width: `${subsProgress}%` }}
                  />
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-400">
                  {meetsSubs
                    ? '✓ 500 सब्सक्राइबर्स का लक्ष्य पूरा हो गया!'
                    : `अभी ${Math.max(0, MONETIZATION_THRESHOLDS.subscribers - user.subscribersCount)} और सब्सक्राइबर्स चाहिए।`}
                </p>
              </div>

              {/* Watch Hours Progress */}
              <div className="space-y-2.5">
                <div className="flex items-end justify-between text-sm">
                  <span className="font-semibold text-neutral-900 dark:text-white">
                    वॉच टाइम लक्ष्य (घंटे)
                  </span>
                  <span className="font-mono tabular-nums font-bold text-neutral-950 dark:text-white">
                    {watchHours.toLocaleString('en-IN')}{' '}
                    <span className="text-neutral-500 font-normal">
                      / {MONETIZATION_THRESHOLDS.watchHours.toLocaleString('en-IN')} घंटे
                    </span>
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      meetsWatch ? 'bg-emerald-600' : 'bg-red-600'
                    }`}
                    style={{ width: `${watchProgress}%` }}
                  />
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-400">
                  {meetsWatch
                    ? '✓ 2,000 घंटे वॉच टाइम पूरा हो गया!'
                    : `अभी ${(Math.max(0, MONETIZATION_THRESHOLDS.watchHours - watchHours)).toFixed(1)} घंटे और वॉच टाइम चाहिए।`}
                </p>
              </div>
            </div>
          </section>

          {/* Earnings Wallet & Withdraw Form */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] p-5 sm:p-6 space-y-5">
              <div>
                <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                  उपलब्ध वॉलेट बैलेंस
                </p>
                <p className="text-3xl font-extrabold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums mt-1">
                  {formatCurrencyInr(user.walletBalance)}
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 tabular-nums">
                  कुल आजीवन कमाई: {formatCurrencyInr(user.totalEarned)}
                </p>
              </div>

              <form onSubmit={handleWithdrawSubmit} className="space-y-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                <h3 className="text-sm font-bold text-neutral-950 dark:text-white">
                  पैसे निकालें (Withdraw)
                </h3>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                    माध्यम चुनें
                  </label>
                  <select
                    value={withdrawMethod}
                    onChange={(e) => setWithdrawMethod(e.target.value)}
                    disabled={!isMonetized}
                    className="w-full h-10 px-3 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-sm focus:outline-none focus:border-red-600 disabled:opacity-60"
                  >
                    <option value="UPI">UPI (PhonePe / GPay / Paytm)</option>
                    <option value="Bank Transfer">बैंक ट्रांसफर (IMPS / NEFT)</option>
                    <option value="PayPal">PayPal</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                    {withdrawMethod === 'UPI' ? 'UPI ID' : withdrawMethod === 'Bank Transfer' ? 'खाता नंबर व IFSC' : 'PayPal ईमेल'}
                  </label>
                  <input
                    type="text"
                    value={accountDetail}
                    onChange={(e) => setAccountDetail(e.target.value)}
                    disabled={!isMonetized}
                    placeholder={withdrawMethod === 'UPI' ? 'name@okaxis' : 'खाता विवरण दर्ज करें'}
                    className="w-full h-10 px-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-sm focus:outline-none focus:border-red-600 disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                    राशि (न्यूनतम ₹{MONETIZATION_THRESHOLDS.minWithdrawalInr})
                  </label>
                  <input
                    type="number"
                    min={MONETIZATION_THRESHOLDS.minWithdrawalInr}
                    step="1"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    disabled={!isMonetized}
                    placeholder="₹500 या अधिक"
                    className="w-full h-10 px-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-sm font-mono tabular-nums focus:outline-none focus:border-red-600 disabled:opacity-60"
                  />
                </div>

                {withdrawError && (
                  <p className="text-xs font-semibold text-red-600 dark:text-red-400">
                    {withdrawError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!isMonetized || user.walletBalance < MONETIZATION_THRESHOLDS.minWithdrawalInr}
                  className="w-full h-10 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-40 text-sm font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {isMonetized ? 'निकासी अनुरोध भेजें' : 'पहले चैनल मोनेटाइज़ करें'}
                </button>
              </form>
            </section>

            {/* Transactions History */}
            <section className="lg:col-span-7 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] p-5 sm:p-6">
              <h3 className="text-base font-bold text-neutral-950 dark:text-white mb-4">
                कमाई और निकासी इतिहास (Transactions)
              </h3>
              {myTransactions.length === 0 ? (
                <div className="py-12 text-center text-sm text-neutral-500 dark:text-neutral-400">
                  अभी कोई लेन-देन नहीं हुआ है। चैनल मोनेटाइज़ होते ही विज्ञापन की कमाई यहाँ दिखने लगेगी।
                </div>
              ) : (
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {myTransactions.map((tx) => {
                    const isWithdrawal = tx.type === 'withdrawal';
                    return (
                      <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                              isWithdrawal
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                            }`}
                          >
                            {isWithdrawal ? (
                              <ArrowUpRight className="w-4 h-4" />
                            ) : (
                              <ArrowDownLeft className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-neutral-900 dark:text-white truncate">
                              {tx.title}
                            </p>
                            <p className="text-xs text-neutral-500 dark:text-neutral-400">
                              {formatRelativeTime(tx.createdAt)}
                              {tx.method ? ` · ${tx.method} (${tx.accountDetail})` : ''}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`font-mono tabular-nums text-sm font-bold shrink-0 ${
                            isWithdrawal
                              ? 'text-neutral-800 dark:text-neutral-200'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {isWithdrawal ? '-' : '+'}
                          {formatCurrencyInr(tx.amount)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: Channel Settings */}
      {tab === 'settings' && (
        <section className="max-w-xl rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] p-6">
          <h2 className="text-base font-bold text-neutral-950 dark:text-white mb-4">
            चैनल प्रोफ़ाइल अपडेट करें
          </h2>
          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar
                name={editName || user.name}
                src={editAvatar}
                color={user.avatarColor}
                size="lg"
              />
              <label className="h-9 px-4 rounded-lg border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <Camera className="w-4 h-4" />
                <span>प्रोफ़ाइल फोटो बदलें</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleAvatarChange(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                चैनल का नाम
              </label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-sm focus:outline-none focus:border-red-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                ईमेल (सुरक्षित)
              </label>
              <input
                type="email"
                value={user.email}
                disabled
                className="w-full h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                चैनल विवरण (Bio)
              </label>
              <textarea
                rows={3}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                className="w-full p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 text-sm focus:outline-none focus:border-red-600 resize-none"
              />
            </div>

            <button
              type="submit"
              className="h-10 px-6 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
            >
              बदलाव सेव करें
            </button>
          </form>
        </section>
      )}
    </div>
  );
};
