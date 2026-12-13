/**
 * One rule for sermon-series URLs (was copied into three pages, and SermonPlayer used
 * encodeURIComponent(name) instead, so its "series" links opened an empty page).
 * Same algorithm as before, so existing links keep working.
 */
export const seriesSlug = (name: string): string => name.trim().toLowerCase().replace(/\s+/g, '-');

export const seriesPath = (name: string): string => `/sermons/series/${encodeURIComponent(seriesSlug(name))}`;
