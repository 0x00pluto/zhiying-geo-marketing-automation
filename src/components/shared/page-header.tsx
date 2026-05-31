import { cn } from "@/lib/utils";

type PageHeaderProps = {
  /** 仅详情页等需要展示与面包屑不同信息时传入 */
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
};

export function PageHeader({
  title,
  description,
  actions,
  className,
}: PageHeaderProps) {
  if (!title && !description && !actions) return null;

  return (
    <div
      className={cn(
        "flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="min-w-0 space-y-0.5">
        {title ? (
          <h1 className="text-base font-semibold leading-6 text-foreground">
            {title}
          </h1>
        ) : null}
        {description ? (
          <p className="text-xs leading-5 text-[#8f959e]">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}
