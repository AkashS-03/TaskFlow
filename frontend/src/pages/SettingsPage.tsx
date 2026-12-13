import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Keyboard, Moon, Save, Shield, Sun, User as UserIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { getApiErrorMessage } from '@/lib/api';

const profileSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
    email: z.string().trim().email('Please enter a valid email address'),
    currentPassword: z.string().optional(),
    newPassword: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.newPassword && data.newPassword.length < 8) return false;
      return true;
    },
    {
      message: 'New password must be at least 8 characters',
      path: ['newPassword'],
    },
  )
  .refine(
    (data) => {
      if (data.newPassword && !data.currentPassword) return false;
      return true;
    },
    {
      message: 'Current password is required to change your password',
      path: ['currentPassword'],
    },
  );

type ProfileValues = z.infer<typeof profileSchema>;

export function SettingsPage() {
  const { user, updateProfile } = useAuth();
  const { theme, setTheme } = useTheme();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      currentPassword: '',
      newPassword: '',
    },
  });

  const onSubmit = async (values: ProfileValues) => {
    try {
      const updated = await updateProfile({
        name: values.name,
        email: values.email,
        ...(values.newPassword
          ? {
              currentPassword: values.currentPassword,
              newPassword: values.newPassword,
            }
          : {}),
      });
      reset({
        name: updated.name,
        email: updated.email,
        currentPassword: '',
        newPassword: '',
      });
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update profile'));
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Profile &amp; Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage your account profile, security credentials, and appearance preferences.
        </p>
      </div>

      {/* Profile Form */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800/80 dark:bg-navy-850"
      >
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          <UserIcon className="h-4 w-4 text-blue-500" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Account Information
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Full Name
            </label>
            <input
              type="text"
              {...register('name')}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-navy-900 dark:text-white"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-rose-500">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Email Address
            </label>
            <input
              type="email"
              {...register('email')}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-navy-900 dark:text-white"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-rose-500">{errors.email.message}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 border-b border-slate-200 pb-3 pt-2 dark:border-slate-800">
          <Shield className="h-4 w-4 text-violet-500" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Change Password (optional)
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Current Password
            </label>
            <input
              type="password"
              placeholder="Leave blank to keep password"
              {...register('currentPassword')}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-navy-900 dark:text-white"
            />
            {errors.currentPassword && (
              <p className="mt-1 text-xs text-rose-500">
                {errors.currentPassword.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              New Password
            </label>
            <input
              type="password"
              placeholder="Minimum 8 characters"
              {...register('newPassword')}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-navy-900 dark:text-white"
            />
            {errors.newPassword && (
              <p className="mt-1 text-xs text-rose-500">{errors.newPassword.message}</p>
            )}
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-glow disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {isSubmitting ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>

      {/* Appearance */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800/80 dark:bg-navy-850">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Appearance
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Choose between TaskFlow&apos;s default dark theme and crisp light mode.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
              theme === 'dark'
                ? 'border-blue-500 bg-blue-500/10'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <Moon className="h-5 w-5 text-blue-400" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Dark Navy
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Default high-contrast focus theme
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
              theme === 'light'
                ? 'border-blue-500 bg-blue-500/10'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <Sun className="h-5 w-5 text-amber-500" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Clean Light
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bright daylight surface palette
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Shortcuts */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800/80 dark:bg-navy-850">
        <div className="flex items-center gap-2">
          <Keyboard className="h-4 w-4 text-blue-500" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Keyboard Shortcuts
          </h2>
        </div>
        <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm dark:bg-navy-900">
          <span className="text-slate-600 dark:text-slate-300">
            Quick create a new task
          </span>
          <kbd className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-navy-850 dark:text-slate-200">
            N
          </kbd>
        </div>
      </div>
    </div>
  );
}

