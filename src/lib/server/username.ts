/** Username rules: the login identifier. Shared by Better Auth's username plugin and the CLI. */

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 32;
/** Applied after normalization, so only lowercase letters appear. */
const USERNAME_PATTERN = /^[a-z0-9_.-]+$/;

/** Trimmed and lowercased; usernames are stored like this, so login is case-insensitive. */
export function normalizeUsername(raw: string): string {
	return raw.trim().toLowerCase();
}

/** Checks an already normalized username: 3-32 chars of letters, digits, `_`, `.` or `-`. */
export function isValidUsername(normalized: string): boolean {
	return (
		normalized.length >= USERNAME_MIN_LENGTH &&
		normalized.length <= USERNAME_MAX_LENGTH &&
		USERNAME_PATTERN.test(normalized)
	);
}

/**
 * Better Auth's core user schema requires a unique `email` column, which this app does not use.
 * Users get this synthetic, non-deliverable value (`.invalid` is a reserved TLD, RFC 2606). It is
 * never shown, entered or sent; the username is the only login identifier.
 */
export function placeholderAddress(normalizedUsername: string): string {
	return `${normalizedUsername}@users.invalid`;
}
