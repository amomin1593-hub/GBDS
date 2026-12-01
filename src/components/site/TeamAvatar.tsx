/** Round photo, or initials on a red background when no photo is set. */
export function TeamAvatar({ name, src, size = 96 }: { name: string; src: string | null; size?: number }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
  const style = { width: size, height: size };
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={size} height={size} loading="lazy" style={style}
      className="shrink-0 rounded-full border-4 border-white bg-wash object-cover shadow-md" />
  ) : (
    <span style={style} aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full border-4 border-white bg-blood-deep text-xl font-bold text-white shadow-md">
      {initials}
    </span>
  );
}
