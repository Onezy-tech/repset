import { Button } from "@/components/ui/button";

export function PaginationBar({
  page,
  limit,
  total,
  totalPages,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
}: {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <div className="flex items-center justify-between mt-4">
      <div className="text-sm opacity-80">
        Showing {from} to {to} of {total} gyms
      </div>
      <div className="flex items-center space-x-2">
        <Button variant="outline" size="sm" onClick={onPrev} disabled={!hasPrev}>
          Previous
        </Button>
        <span className="text-sm">Page {page} of {totalPages}</span>
        <Button variant="outline" size="sm" onClick={onNext} disabled={!hasNext}>
          Next
        </Button>
      </div>
    </div>
  );
}

