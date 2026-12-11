import { Link } from 'react-router';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <p className="text-6xl font-bold text-brand-600">404</p>
      <h1 className="mt-4 text-xl font-semibold text-slate-900">Page not found</h1>
      <Link to="/" className="mt-6 text-sm font-medium text-brand-600 hover:underline">
        Go back home
      </Link>
    </div>
  );
}
