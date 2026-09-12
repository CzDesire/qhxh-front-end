/** 多个菜单前缀重叠时，选最长匹配，避免 /content/courses 把合集/教辅也点亮。 */
export function matchingMenuPath(pathname: string, itemPaths: string[]): string | null {
  const matches = itemPaths.filter((itemPath) => {
    if (itemPath === '/') return pathname === '/';
    return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
  });
  if (!matches.length) return null;
  return matches.reduce((best, path) => (path.length > best.length ? path : best));
}
