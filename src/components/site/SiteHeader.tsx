import Link from "next/link";
import { Logo } from "./Logo";

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex h-[76px] max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-5">
        <Logo />
        <nav className="flex items-center gap-1 text-sm">
          <Link href="/donate" className="btn btn-ghost hidden sm:inline-flex">Become a donor</Link>
          <Link href="/track" className="btn btn-ghost hidden sm:inline-flex">Track a request</Link>
          <Link href="/request" className="btn btn-primary">Request blood</Link>
        </nav>
      </div>
    </header>
  );
}
