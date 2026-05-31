"use client";

import { useReadOnly } from "@/components/layout/read-only-context";

export function ReadOnlyFieldset({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const readOnly = useReadOnly();
  return (
    <fieldset disabled={readOnly} className={className}>
      {children}
    </fieldset>
  );
}
