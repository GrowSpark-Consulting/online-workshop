import { FileText } from "lucide-react";

export function BrochurePlaceholder({ message }: { message?: string }) {
  return (
    <div className="flex aspect-[3/4] max-h-[720px] w-full flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-300 bg-white p-8 text-center sm:aspect-[4/3]">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        <FileText className="h-8 w-8" aria-hidden />
      </div>
      <p className="mt-5 text-lg font-bold text-ink-900">Brochure coming soon</p>
      <p className="mt-2 max-w-sm text-slate-500">
        {message ?? "The detailed workshop brochure is being finalised. You can still register now to reserve your place."}
      </p>
    </div>
  );
}
