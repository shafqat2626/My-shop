import React, { useState } from 'react';
import { Check, Crown, LogOut, ShieldCheck, User as UserIcon } from 'lucide-react';
import { UserProfile } from '../types/database';

interface ProfileViewProps {
  user: UserProfile;
  tableCount: number;
  onUpdateUser: (user: UserProfile) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  tableCount,
  onUpdateUser,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [emailInput, setEmailInput] = useState(user.email);
  const [nameInput, setNameInput] = useState(user.name);
  const [passwordInput, setPasswordInput] = useState('');
  const [authMsg, setAuthMsg] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim() || !passwordInput.trim()) {
      setAuthMsg('Enter email and password to sign in.');
      return;
    }
    onUpdateUser({
      ...user,
      name: nameInput.trim() || emailInput.split('@')[0],
      email: emailInput.trim(),
      authProvider: 'email',
    });
    setPasswordInput('');
    setAuthMsg(
      authMode === 'login' ? 'Signed in to SmartTable Pro.' : 'Account created and linked locally.'
    );
  };

  const handleGoogleSignIn = () => {
    onUpdateUser({
      ...user,
      name: user.name || 'Elena Rostova',
      email: user.email || 'elena@smarttable.app',
      authProvider: 'google',
    });
    setAuthMsg('Signed in with Google account.');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20 lg:pb-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Account & Subscription
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Manage your profile, authentication, and SmartTable Pro plan
        </p>
      </div>

      {/* Profile Header */}
      <section className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          {!avatarFailed && user.photoUrl ? (
            <img
              src={user.photoUrl}
              alt={user.name}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-16 h-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 flex items-center justify-center">
              <UserIcon className="w-7 h-7" />
            </div>
          )}
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {user.name}
            </h2>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
              <span>{user.email}</span>
              <span aria-hidden="true">·</span>
              <span>{user.plan === 'pro' ? 'Pro Plan' : 'Free Plan'}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{tableCount} tables created</span>
            </div>
          </div>
        </div>

        {user.authProvider !== 'guest' && (
          <button
            type="button"
            onClick={() =>
              onUpdateUser({
                ...user,
                authProvider: 'guest',
              })
            }
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        )}
      </section>

      {/* Authentication Card */}
      <section className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Profile & Sign-In Credentials
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Email/Password or Google Sign-In
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
                authMode === 'login'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
                authMode === 'register'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Register
            </button>
          </div>
        </div>

        <form onSubmit={handleAuthSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Full Name"
            className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <input
            type="email"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="Email address"
            className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <input
            type="password"
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            placeholder="Password"
            className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <div className="sm:col-span-3 flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium"
            >
              {authMode === 'login' ? 'Sign In with Email' : 'Create Account'}
            </button>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              Continue with Google
            </button>
            {authMsg && (
              <span className="text-xs text-teal-700 dark:text-teal-400">{authMsg}</span>
            )}
          </div>
        </form>
      </section>

      {/* Subscription Plan Comparison (Free vs Pro) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Free Plan
              </span>
              <span className="font-mono text-lg font-bold tabular-nums">$0 / mo</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              For individual offline spreadsheets and quick mobile lists
            </p>
            <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 pt-2">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-teal-700 shrink-0" />
                Up to 5 customizable tables
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-teal-700 shrink-0" />
                All 19 custom field types & offline IndexedDB
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-teal-700 shrink-0" />
                CSV & Excel import/export + basic reports
              </li>
            </ul>
          </div>
          <button
            type="button"
            disabled={user.plan === 'free'}
            onClick={() => onUpdateUser({ ...user, plan: 'free' })}
            className={`w-full py-2.5 rounded-xl text-xs font-medium border ${
              user.plan === 'free'
                ? 'border-slate-200 dark:border-slate-700 text-slate-400 cursor-default'
                : 'border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {user.plan === 'free' ? 'Current Plan' : 'Switch to Free'}
          </button>
        </div>

        <div className="p-6 rounded-2xl border border-teal-700/40 bg-white dark:bg-slate-900 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
                <Crown className="w-4 h-4 text-amber-500" />
                SmartTable Pro
              </span>
              <span className="font-mono text-lg font-bold tabular-nums text-teal-700 dark:text-teal-400">
                $9 / mo
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              For growing operations teams needing unlimited tables, cloud sync, and PDF reports
            </p>
            <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 pt-2">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-teal-700 shrink-0" />
                Unlimited database tables & folders
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-teal-700 shrink-0" />
                Google Drive, Firebase & OneDrive cloud sync
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-teal-700 shrink-0" />
                Formatted PDF reports & full analytics
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-teal-700 shrink-0" />
                Advanced conditional & aggregate formulas
              </li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onUpdateUser({ ...user, plan: 'pro' })}
            className={`w-full py-2.5 rounded-xl text-xs font-medium ${
              user.plan === 'pro'
                ? 'bg-teal-50 dark:bg-teal-950 text-teal-800 dark:text-teal-200 border border-teal-700/30'
                : 'bg-teal-700 hover:bg-teal-800 text-white'
            }`}
          >
            {user.plan === 'pro' ? 'Pro Plan Active' : 'Activate Pro Plan (Play Billing)'}
          </button>
        </div>
      </section>
    </div>
  );
};
