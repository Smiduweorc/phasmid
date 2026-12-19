# Phasmid

![Phasmid Logo](https://raw.githubusercontent.com/Smiduweorc/phasmid/refs/heads/master/assets/logo.png)

Phasmid normalizes email addresses with each provider's rules (Gmail dots, `+tags`, alias domains), so two addresses for the same mailbox compare equal.

## Installation

```bash
npm install phasmid
```

ESM only, no runtime dependencies, no `node:` imports. Node 26+ (CI runs Node 26 on Linux, macOS and Windows), Bun and Deno (CI runs the built package on both), and browsers (checked by hand in Chromium, not in CI).

## Quick start

```ts
import { normalizeEmail, isSameEmail, getEmailProvider } from "phasmid";

normalizeEmail("John.Doe+newsletter@googlemail.com"); // "johndoe@gmail.com"
normalizeEmail("John.Doe+news@outlook.com");          // "john.doe@outlook.com" (dots kept)
normalizeEmail("john-shopping@yahoo.com");            // "john@yahoo.com"  (Yahoo uses '-')
normalizeEmail("Jane@Example.COM");                   // "Jane@example.com" (unknown domain: conservative)

isSameEmail("a.b@gmail.com", "ab+promo@gmail.com");   // true
getEmailProvider("x@hotmail.co.uk");                  // "microsoft"
```

## Why canonicalization?

Mail providers apply their own rules to decide which mailbox an address reaches:

| Behavior                       | Example                                              | Same mailbox? |
| ------------------------------ | ---------------------------------------------------- | ------------- |
| Plus/sub-address tagging       | `you+anything@gmail.com` -> `you@gmail.com`          | yes           |
| Dot-insensitivity (Gmail)      | `y.o.u@gmail.com` -> `you@gmail.com`                 | yes           |
| Alias domains (Gmail)          | `you@googlemail.com` -> `you@gmail.com`              | yes           |
| Case-insensitivity             | `You@gmail.com` -> `you@gmail.com`                   | yes           |

## API reference

Every function takes an optional `options` object (see [Configuration](#configuration)).

### `normalizeEmail(email, options?) => string`

Returns the canonical form of `email`. Throws [`PhasmidError`](#phasmiderror) if `email` is not a string. Invalid input (see [Edge cases](#edge-cases)) is not run through any provider rule: it is returned trimmed and otherwise unchanged.

```ts
normalizeEmail("  Foo.Bar+spam@GMAIL.com "); // "foobar@gmail.com"
```

### `normalizeEmailDetailed(email, options?) => NormalizedEmail`

Like `normalizeEmail`, but returns the full breakdown:

```ts
normalizeEmailDetailed("John.Doe+promo@gmail.com");
// {
//   normalized: "johndoe@gmail.com",
//   local: "johndoe",
//   domain: "gmail.com",
//   providerId: "gmail",   // null for unknown domains
//   subaddress: "promo",   // the stripped tag, or null
//   valid: true,           // did the input, as given, look like an address?
// }
```

### `isSameEmail(a, b, options?) => boolean`

`true` when `a` and `b` are both valid and normalize to the same canonical address (i.e. deliver to the same mailbox under the configured rules). Invalid input never matches anything, including an identical invalid string.

```ts
isSameEmail("J.Doe+work@gmail.com", "jdoe@googlemail.com"); // true
isSameEmail("a@outlook.com", "a@hotmail.com");              // false (distinct mailboxes)
```

### `getEmailProvider(email, options?) => string | null`

Returns the id of the provider that owns the address's domain, or `null` if no provider matches (or the input is not a valid address). Never throws.

```ts
getEmailProvider("a@proton.me");   // "proton"
getEmailProvider("a@example.com"); // null
```

### `PhasmidError`

The one error phasmid throws for its own refusals. It extends `TypeError`, its message starts with `phasmid: `, and it carries a `code` and a `subject` (the value the refusal is about, or `undefined`):

| `code`                 | Thrown when                                                    | `subject`                    |
| ---------------------- | -------------------------------------------------------------- | ---------------------------- |
| `email-not-string`     | the email is not a string                                      | its `typeof`                 |
| `resolver-missing`     | an async call has no `resolveMx` function                      | `undefined`                  |
| `invalid-mx-providers` | `mxProviders` is not an array                                  | `undefined`                  |
| `invalid-mx-rule`      | an MX rule has no id, a duplicate id, or bad `mxHosts`         | the rule id, if it has one   |
| `invalid-mx-override`  | an override names an unknown rule, or a domain maps two ways   | the domain                   |
| `invalid-mx-records`   | `resolveMx` or `mxCache.get` returned something not MX records | `resolveMx` or `mxCache.get` |

```ts
import { PhasmidError } from "phasmid";

try {
  await normalizeEmailAsync(email, options);
} catch (e) {
  if (e instanceof PhasmidError && e.code === "invalid-mx-records") { /* fix the resolver */ }
  throw e;
}
```

Errors from your `resolveMx` or `mxCache` are rethrown as they are and are never a `PhasmidError`.

### `DEFAULT_PROVIDERS`

The read-only array of built-in [`ProviderRule`](#options-reference) objects, exported so you can inspect or build on top of it.

```ts
import { DEFAULT_PROVIDERS } from "phasmid";
DEFAULT_PROVIDERS.flatMap((p) => p.domains); // every recognized domain
```

## Built-in providers

| id          | Separator | Removes dots | Alias domain | Notable domains                           |
| ----------- | :-------: | :----------: | ------------ | ----------------------------------------- |
| `gmail`     |    `+`    |     yes      | `gmail.com`  | gmail.com, googlemail.com                 |
| `microsoft` |    `+`    |      no      | none         | outlook.\*, hotmail.\*, live.\*, msn.com  |
| `yahoo`     |    `-`    |      no      | none         | yahoo.\*, ymail.com, rocketmail.com       |
| `icloud`    |    `+`    |      no      | none         | icloud.com, me.com, mac.com               |
| `fastmail`  |    `+`    |      no      | none         | fastmail.com, fastmail.fm                 |
| `proton`    |    `+`    |      no      | none         | protonmail.com, proton.me, pm.me          |
| `yandex`    |    `+`    |      no      | none         | yandex.\*, ya.ru                          |
| `zoho`      |    `+`    |      no      | none         | zoho.com, zohomail.com, zoho.eu           |
| `mailfence` |    `+`    |      no      | none         | mailfence.com                             |
| `runbox`    |    `+`    |      no      | none         | runbox.com                                |
| `pobox`     |    `+`    |      no      | none         | pobox.com                                 |
| `tutanota`  |    `+`    |      no      | none         | tuta.com, tutanota.com, keemail.me        |
| `posteo`    |    `+`    |      no      | none         | posteo.de, posteo.net                     |
| `mailbox`   |    `+`    |      no      | none         | mailbox.org                               |
| `aol`       |   none    |      no      | none         | aol.com, aim.com                          |

All built-in providers lowercase the local part (they are case-insensitive in practice).

For unknown domains only the domain is lowercased. The local part is left
alone, because RFC 5321 allows case-sensitive local parts and two real
mailboxes should not be merged by accident. To change that, set a
[`defaultRule`](#a-default-rule-for-every-domain).

## Configuration

### Add your own provider

Pass extra rules via `providers`. They are matched by domain and take precedence over the built-ins.

```ts
import { normalizeEmail, type ProviderRule } from "phasmid";

const corporate: ProviderRule = {
  id: "corp",
  domains: ["mycompany.com", "mycompany.co"],
  canonicalDomain: "mycompany.com", // collapse the alias
  lowercaseLocal: true,
  removeDots: true,
  subaddressSeparators: ["+"],
};

normalizeEmail("John.Doe+x@mycompany.co", { providers: [corporate] });
// "johndoe@mycompany.com"
```

### Override a built-in provider

A user provider that lists an existing domain wins, letting you change behavior per domain:

```ts
// Treat gmail.com strictly: keep dots, don't collapse googlemail, just lowercase.
normalizeEmail("John.Doe@gmail.com", {
  providers: [{ id: "gmail-strict", domains: ["gmail.com"], lowercaseLocal: true }],
});
// "john.doe@gmail.com"
```

### Replace all providers

Ignore the built-ins entirely and use only your own:

```ts
normalizeEmail("a@gmail.com", {
  replaceDefaultProviders: true,
  providers: [{ id: "only", domains: ["only.com"], subaddressSeparators: ["+"] }],
});
// gmail.com now matches nothing -> conservative default
```

### A default rule for every domain

Apply rules to domains that match no provider, e.g. strip `+tags` everywhere:

```ts
normalizeEmail("john+tag@example.com", {
  defaultRule: { lowercaseLocal: true, subaddressSeparators: ["+"] },
});
// "john@example.com"
```

A `defaultRule` never overrides a matched provider (Yahoo still uses `-`, etc.).

### Custom domains by MX lookup

A company domain on Google Workspace or Microsoft 365 is on no provider list. The async functions (`normalizeEmailAsync`, `normalizeEmailDetailedAsync`, `getEmailProviderAsync`, `isSameEmailAsync`) look up the MX records of a valid address whose domain no provider lists, and apply the rule of the host they point at. They take the same options as the sync functions, plus a required `resolveMx`.

```ts
import { resolveMx as lookup } from "node:dns/promises";
import { normalizeEmailAsync, type MxResolver } from "phasmid";

// node:dns rejects for a domain with no MX records; here that means "none".
const resolveMx: MxResolver = (domain) =>
  lookup(domain).catch((e) => {
    if (e.code === "ENODATA" || e.code === "ENOTFOUND") return [];
    throw e;
  });

await normalizeEmailAsync("Jane.Doe+news@anthropic.com", { resolveMx });
// "jane.doe@anthropic.com" (Workspace: tag stripped, dots and domain kept)
```

That resolver runs on Node, Bun and Deno. In a browser, use DNS over HTTPS:

```ts
const resolveMx: MxResolver = async (domain) => {
  const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`;
  const response = await fetch(url, { headers: { accept: "application/dns-json" }, signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`DoH lookup for ${domain} failed: HTTP ${response.status}`);
  const { Status, Answer = [] } = await response.json();
  if (Status === 3) return []; // NXDOMAIN
  if (Status !== 0) throw new Error(`DoH lookup for ${domain} failed: DNS status ${Status}`);
  return Answer.filter((a) => a.type === 15).map((a) => {
    const [priority, exchange] = a.data.split(" ");
    return { priority: Number(priority), exchange };
  });
};
```

Built-in MX rules (`DEFAULT_MX_PROVIDERS`). Each MX host matches itself and every host below it:

| id                 | MX hosts                                                           |
| ------------------ | ------------------------------------------------------------------ |
| `google-workspace` | `google.com`, `googlemail.com`                                     |
| `microsoft-365`    | `mail.protection.outlook.com`, `mx.microsoft`                      |
| `zoho-custom`      | `zoho.com`, `zoho.eu`, `zoho.in`, `zoho.com.au`, `zohomail.com`    |
| `fastmail-custom`  | `messagingengine.com`                                              |
| `proton-custom`    | `protonmail.ch`                                                    |

All five lowercase the local part and strip `+` tags. None remove dots (only gmail.com ignores them) and none rewrite the domain. Records are tried lowest `priority` first, and the first host a rule matches decides.

| Option                      | Type                           | Default | Effect                                                              |
| --------------------------- | ------------------------------ | ------- | ------------------------------------------------------------------- |
| `resolveMx`                 | `(domain) => Promise<MxRecord[]>` | none, required | Looks up MX records. Its errors are rethrown unchanged.   |
| `mxProviders`               | `MxProviderRule[]`             | `[]`    | Checked before the built-ins. Reusing a built-in id replaces it.    |
| `replaceDefaultMxProviders` | `boolean`                      | `false` | Use only `mxProviders`.                                             |
| `mxOverrides`               | `Record<string, string \| null>` | `{}` | Domain to rule id, or `null` for no rule. Skips the lookup.         |
| `mxCache`                   | `MxCache`                      | none    | Your store for lookups. Without it, every call resolves.            |

```ts
await normalizeEmailAsync(email, {
  resolveMx,
  mxProviders: [{ id: "corp", mxHosts: ["mx.corp.example"], lowercaseLocal: true, subaddressSeparators: ["+"] }],
  mxOverrides: { "legacy.example": null, "acme.example": "microsoft-365" },
});
```

A malformed option (a missing `resolveMx`, a duplicate rule id, an `mxHosts` entry that is not a host name, an override naming an unknown id) rejects with a [`PhasmidError`](#phasmiderror), as does a resolver or store returning something other than an array of `{ exchange, priority }` records.

#### Caching lookups

`mxCache` takes any object with `get(domain)` and `set(domain, records)`, sync or async; a `Map` works as is. Phasmid calls `get` before resolving and `set` after a successful lookup. Expiry and refresh are up to your store:

```ts
const mxCache: MxCache = {
  get: async (domain) => {
    const value = await redis.get(`mx:${domain}`);
    return value === null ? undefined : JSON.parse(value);
  },
  set: (domain, records) => redis.set(`mx:${domain}`, JSON.stringify(records), "EX", 86400),
};
```

Keys are lowercased domains, values are the raw records, so a rule change applies to cached domains too. A domain with no MX records is stored as `[]`, and `[]` is a hit. A lookup that fails is not stored. Errors the store throws are rethrown unchanged.

### Options reference

```ts
interface NormalizeOptions {
  providers?: ProviderRule[];        // extra/override rules (win by domain)
  replaceDefaultProviders?: boolean; // ignore the built-ins entirely (default: false)
  defaultRule?: DefaultRule;         // rule for unmatched domains
  lowercaseDomain?: boolean;         // default: true
}

interface ProviderRule {
  id: string;                        // stable identifier, e.g. "gmail"
  domains: string[];                 // domains this rule applies to (case-insensitive)
  canonicalDomain?: string;          // collapse all matched domains to this one
  lowercaseLocal?: boolean;          // lowercase the local part
  removeDots?: boolean;              // strip dots from the local part (Gmail)
  subaddressSeparators?: string[];   // tag separators, e.g. ["+"] or ["-"]
}

// DefaultRule is a ProviderRule without `id`, `domains`, or `canonicalDomain`.
```

## Recipes

Deduplicate a list of addresses:

```ts
import { normalizeEmail } from "phasmid";

const unique = [...new Map(
  rawEmails.map((e) => [normalizeEmail(e), e]),
).values()];
```

Block re-registration with an aliased address:

```ts
import { isSameEmail } from "phasmid";

const alreadyUsed = existingUsers.some((u) => isSameEmail(u.email, signup.email));
```

Store a canonical key next to the original:

```ts
import { normalizeEmailDetailed } from "phasmid";

const { normalized, valid } = normalizeEmailDetailed(input);
if (!valid) throw new Error("Invalid email");
await db.users.insert({ email: input, emailKey: normalized });
```

## Edge cases

- The address is split on the last `@`.
- Quoted local parts (`"a..b"@x.com`) are preserved verbatim, with no dot/tag transforms.
- A separator at index 0 (`+tag@gmail.com`) is ignored, since stripping it would empty the local part.
- Only the first separator is used as the cut point (`a+b+c` becomes `a`).
- Domains are lowercased by default; the matched provider's `canonicalDomain` (if any) wins.
- Non-string input throws `PhasmidError` with code `email-not-string`.
- Validity is decided on the trimmed input before any provider rule runs, so a tag cannot smuggle anything past it. Input is invalid when it has no `@`, an empty local part, a domain that is not dot-separated labels of letters, digits and hyphens, or an unquoted local part containing whitespace, a control character, or any of `( ) < > [ ] : ; @ \ , "`. A quoted local part may contain anything except control characters, with `"` and `\` backslash-escaped. A local part that dot removal would empty (`...@gmail.com`) is also invalid.
- Invalid input comes back with `valid: false`, `normalized` set to the trimmed input with nothing else changed, `providerId` and `subaddress` set to `null`, and `local`/`domain` as split from the input. `getEmailProvider` returns `null` for it and `isSameEmail` returns `false`.

## Limitations

- `valid` is a syntactic check. It is not full RFC 5322 validation and does not check that the mailbox exists. The async functions look up MX only to pick a rule.
- Provider rules match what the providers did when they were written, and providers change. Override any of them with `providers`.
- Fastmail-style subdomain addressing (`tag@user.fastmail.com`) is not resolved, because it depends on the account's domain layout.
- MX names the server that receives the mail. A Workspace or Microsoft 365 domain behind a filtering gateway (Proofpoint, Mimecast) has the gateway's MX hosts and gets no rule. Add an `mxOverrides` entry for it.
- A Microsoft 365 tenant admin can turn plus-addressing off, after which `a+b@` and `a@` are different mailboxes. For such a tenant, override `microsoft-365` without `subaddressSeparators`.
- Timeouts, retries and coalescing of concurrent lookups for one domain are not included: put them in your `resolveMx` (Firefly does all three). How long a cached lookup stays fresh is your store's call (Repletes handles refresh policy).

## TypeScript 7

`tsc` is TypeScript 7 (the native compiler), installed as `typescript7`. The
`typescript` name points at `@typescript/typescript6` because TypeDoc still
loads the TypeScript 6 JavaScript API, which TypeScript 7 does not ship. Drop
the alias once TypeDoc supports TypeScript 7.

## License

ISC

## Commits

The commits in this repo are a bit more deliberate, as this small library is not on GitLab.
