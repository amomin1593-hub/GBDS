export function portalReturnPath(path: string | undefined) {
  if (path && /^\/dashboard(?:\/[a-zA-Z0-9_-]+)*\/?$/.test(path)) return path;
  return "/dashboard";
}
