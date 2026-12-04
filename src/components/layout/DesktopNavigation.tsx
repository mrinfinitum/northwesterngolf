"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavigationItem } from "@/config/site";
import { ChevronDownIcon } from "@/components/ui/icons";

/** The menu item for the page you're on: its own link, or a page in its dropdown. */
function isCurrent(item: NavigationItem, pathname: string) {
  const hrefs = [item.href, ...(item.children ?? []).map((child) => child.href)];
  return hrefs.some((href) => href && href !== "/" && (pathname === href || pathname.startsWith(`${href}/`)));
}

export function DesktopNavigation({ items }: { items: NavigationItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Primary navigation" className="desktop-nav">
      <ul className="desktop-nav__list">
        {items.map((item) => (
          <li className={`desktop-nav__item${isCurrent(item, pathname) ? " is-current" : ""}`} key={item.label}>
            {item.children ? (
              <>
                {item.href ? (
                  <Link aria-haspopup="true" className="desktop-nav__link" href={item.href}>
                    {item.label}
                    <ChevronDownIcon />
                  </Link>
                ) : (
                  <button aria-haspopup="true" className="desktop-nav__link" type="button">
                    {item.label}
                    <ChevronDownIcon />
                  </button>
                )}
                <div className="desktop-nav__dropdown">
                  <ul>
                    {item.children.map((child) => (
                      <li key={child.href}>
                        <Link className="desktop-nav__dropdown-link" href={child.href}>
                          <span className="reversed-link">{child.label}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            ) : item.href ? (
              <Link className="desktop-nav__link" href={item.href}>{item.label}</Link>
            ) : (
              <span className="desktop-nav__link">{item.label}</span>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
