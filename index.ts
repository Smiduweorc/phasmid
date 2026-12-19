/**
 * Phasmid: provider-aware email normalization and canonicalization.
 *
 * @example
 * ```ts
 * import { normalizeEmail, isSameEmail } from "Phasmid";
 *
 * normalizeEmail("John.Doe+newsletter@googlemail.com"); // "johndoe@gmail.com"
 * isSameEmail("a.b@gmail.com", "ab@gmail.com");          // true
 * ```
 */

export { PhasmidError, type PhasmidErrorCode } from "./src/errors.js";

export {
	getEmailProviderAsync,
	isSameEmailAsync,
	normalizeEmailAsync,
	normalizeEmailDetailedAsync,
} from "./src/mx.js";
export {
	getEmailProvider,
	isSameEmail,
	normalizeEmail,
	normalizeEmailDetailed,
} from "./src/normalize.js";

export { DEFAULT_MX_PROVIDERS, DEFAULT_PROVIDERS } from "./src/providers.js";

export type {
	DefaultRule,
	LocalPartRules,
	MxCache,
	MxNormalizeOptions,
	MxProviderRule,
	MxRecord,
	MxResolver,
	NormalizedEmail,
	NormalizeOptions,
	ProviderRule,
} from "./src/types.js";
