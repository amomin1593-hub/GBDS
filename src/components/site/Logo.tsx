import Link from "next/link";

export function DropMark({ className = "h-7 w-7" }: { className?: string }) {
  return <img src="/gbds-mark.png" alt="" width={94} height={128} className={`object-contain ${className}`} />;
}

export function Logo({ href = "/", tone = "dark" }: { href?: string; tone?: "dark" | "light" }) {
  return (
    <Link href={href} aria-label="GIFT Blood Donors Society home"
      className={`inline-flex min-w-0 shrink items-center ${tone === "light" ? "rounded-lg bg-white p-2" : ""}`}>
      <img src="/gbds-logo.webp" alt="" width={900} height={296} className="h-auto w-36 sm:w-48" />
    </Link>
  );
}
