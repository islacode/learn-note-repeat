'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isActive } from '@/helpers/urls';

const navItems = [
  { href: '/', label: 'Home' },
  { href: '/notes', label: 'Notes' },
  { href: '/settings', label: 'Settings' },
];

export default function NavBar() {
  const pathname = usePathname();

  return (
    <nav className="border-b border-(--border) bg-(--surface) shadow-sm">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
        {navItems.map((item) => {
          const active = isActive(item.href, pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              aria-disabled={active}
              {...(active ? { onClick: (e) => e.preventDefault() } : {})}
              className={['btn', active ? 'disabled' : ''].join(' ')}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
