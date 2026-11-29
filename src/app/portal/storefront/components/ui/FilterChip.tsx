import { X } from "lucide-react";

interface FilterChipProps {
  label: string;
  onClear: () => void;
}

export default function FilterChip({ label, onClear }: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onClear}
      className="inline-flex items-center gap-1 rounded-sm border border-brand bg-brand-soft px-2 py-1 text-xs text-brand"
    >
      {label}
      <X className="h-3 w-3" />
    </button>
  );
}
