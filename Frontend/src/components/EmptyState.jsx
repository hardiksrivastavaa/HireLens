import { Link } from 'react-router-dom';
import { FilePlus2, Inbox } from 'lucide-react';

export default function EmptyState({ title = 'No comparisons yet', message, showAction = true }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
        <Inbox className="size-6" />
      </span>
      <h3 className="mt-4 text-base font-semibold">{title}</h3>
      {message && <p className="mt-1 max-w-sm text-sm text-gray-500">{message}</p>}
      {showAction && (
        <Link to="/compare" className="btn btn-primary mt-5">
          <FilePlus2 className="size-4" />
          New Comparison
        </Link>
      )}
    </div>
  );
}
