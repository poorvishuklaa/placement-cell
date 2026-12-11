import { useState } from 'react';
import { useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import { api, errorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, Card, Field } from '../components/ui.jsx';

export default function ChangePassword() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const forced = user?.mustChangePassword;

  const onSubmit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirm) return toast.error('New passwords do not match');
    setSaving(true);
    try {
      await api.patch('/auth/password', { currentPassword: form.currentPassword, newPassword: form.newPassword });
      toast.success('Password updated');
      setUser({ ...user, mustChangePassword: false });
      navigate(user.role === 'student' ? '/home' : '/dashboard', { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-md p-6">
        <h1 className="text-xl font-semibold text-slate-900">{forced ? 'Set a new password' : 'Change password'}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {forced ? 'You are using a temporary password. Choose your own to continue.' : 'Use at least 8 characters with a letter and a number.'}
        </p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <Field label="Current password">
            <input className="input" type="password" required value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
          </Field>
          <Field label="New password" hint="At least 8 characters, with a letter and a number">
            <input className="input" type="password" required minLength={8} value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
          </Field>
          <Field label="Confirm new password">
            <input className="input" type="password" required value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
          </Field>
          <div className="flex justify-between gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => (forced ? logout() : navigate(-1))}>
              {forced ? 'Log out' : 'Cancel'}
            </Button>
            <Button type="submit" loading={saving}>
              Update password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
