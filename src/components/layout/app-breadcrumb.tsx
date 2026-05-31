"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { buildAppBreadcrumbs } from "@/config/app-nav";
import { cn } from "@/lib/utils";

const linkClass =
  "text-sm leading-[22px] text-[#8f959e] transition-colors hover:text-[#1f2329]";
const pageClass = "text-sm leading-[22px] font-medium text-[#1f2329]";
const separatorClass = "text-sm leading-[22px] text-[#bbbfc4]";

export function AppBreadcrumb() {
  const pathname = usePathname();
  const crumbs = buildAppBreadcrumbs(pathname);

  return (
    <Breadcrumb className="-mb-0.5">
      <BreadcrumbList className="flex-wrap items-center gap-1.5 text-sm">
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;

          return (
            <React.Fragment key={`${crumb.label}-${index}`}>
              {index > 0 ? (
                <BreadcrumbSeparator
                  className={cn(separatorClass, "[&>svg]:hidden")}
                >
                  <span aria-hidden className="px-0.5">
                    /
                  </span>
                </BreadcrumbSeparator>
              ) : null}
              <BreadcrumbItem>
                {isLast || !crumb.href ? (
                  isLast ? (
                    <BreadcrumbPage className={pageClass}>
                      {crumb.label}
                    </BreadcrumbPage>
                  ) : (
                    <span className={linkClass}>{crumb.label}</span>
                  )
                ) : (
                  <BreadcrumbLink asChild className={linkClass}>
                    <Link href={crumb.href}>{crumb.label}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </React.Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
