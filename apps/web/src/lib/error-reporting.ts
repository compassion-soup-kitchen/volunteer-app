/**
 * What an error report may say. Errors go to PostHog only when the kitchen has
 * configured it, and a report must never carry anything about a volunteer.
 *
 * Error messages are the main risk: a Prisma error quotes the query it failed
 * on, names and emails included, and a JSON error quotes the body. URLs are the
 * other one: reset and verification links carry a token, staff pages carry
 * volunteer ids. So nothing is passed on by default. `scrubErrorProperties`
 * rebuilds each report from an allowlist, and a message goes out only when it
 * matches a shape known to hold no data. The full error is still in the
 * container log, where it has always been.
 *
 * Pure and dependency-free: shared by error-reporting-server.ts and
 * error-reporting-browser.ts.
 */

export interface ErrorReportingConfig {
  token: string;
  /** Origin only, e.g. `https://eu.i.posthog.com`. */
  host: string;
}

/**
 * Both values or nothing: with either missing or malformed, reporting is off.
 * Only a project token (`phc_`) is accepted. These variables reach the browser,
 * and a personal API key pasted here by mistake must not be used from there.
 */
export function parseErrorReportingConfig(
  token: string | undefined,
  host: string | undefined,
): ErrorReportingConfig | null {
  const trimmedToken = token?.trim() ?? "";
  if (!/^phc_\w+$/.test(trimmedToken)) return null;
  try {
    const url = new URL(host?.trim() ?? "");
    if (url.protocol !== "https:") return null;
    return { token: trimmedToken, host: url.origin };
  } catch {
    return null;
  }
}

/** Written out in full so Next.js can inline both values at build time. */
export function errorReportingConfig(): ErrorReportingConfig | null {
  return parseErrorReportingConfig(
    process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN,
    process.env.NEXT_PUBLIC_POSTHOG_HOST,
  );
}

export const WITHHELD_MESSAGE = "Message withheld, as it could name someone";

/**
 * Messages that describe code, not data. A string on the right replaces the
 * message, for shapes whose tail can quote the page.
 */
const SAFE_MESSAGES: [pattern: RegExp, replacement?: string][] = [
  [/^Cannot (read|set) propert(y|ies) of (undefined|null)( \((reading|setting) '[A-Za-z_$]{1,40}'\))?$/],
  [/^(undefined|null) is not an object( \(evaluating '[A-Za-z_$.]{1,60}'\))?$/],
  [/^[A-Za-z_$][\w$.]{0,60} is not (a function|defined|iterable|a constructor)$/],
  [/^(Failed to fetch|Load failed|fetch failed)$/],
  [/^NetworkError when attempting to fetch resource\.?$/],
  [/^(Invalid time value|Invalid Date|Invalid array length)$/],
  [/^Maximum call stack size exceeded\.?$/],
  [/^(The operation was aborted\.?|This operation was aborted|Connection closed\.)$/],
  [/^Failed to load chunk /, "Failed to load chunk"],
  [/^Loading chunk /, "Loading chunk failed"],
];

const REACT_ERROR = /^Minified React error #(\d{1,4})\b/;

export function scrubMessage(message: unknown): string {
  if (typeof message !== "string") return WITHHELD_MESSAGE;
  for (const [pattern, replacement] of SAFE_MESSAGES) {
    if (pattern.test(message)) return replacement ?? message;
  }
  const react = REACT_ERROR.exec(message);
  return react ? `Minified React error #${react[1]}` : WITHHELD_MESSAGE;
}

/** Machine codes such as `P2002`, `ECONNREFUSED` or `ERR_INVALID_URL`. */
export function errorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("code" in error)) return undefined;
  return keepMatching(error.code, CODE);
}

/**
 * A path with anything that could identify someone masked: only segments that
 * read like a route name survive, so ids, tokens and addresses never do.
 */
export function maskPath(pathname: string): string {
  return pathname
    .split("/")
    .map((segment) => (segment === "" || /^[a-z][a-z-]{0,24}$/.test(segment) ? segment : "[id]"))
    .join("/");
}

/**
 * The label a caught error is logged under, e.g. `[background-jobs] shift
 * reminders failed`. Labels are written in the code, never built from data;
 * digits and `@` are refused in case one ever is.
 */
export function logLabel(args: readonly unknown[]): string | undefined {
  const label = args[0];
  if (typeof label !== "string") return undefined;
  return keepMatching(label.trim().replace(/:$/, ""), LABEL);
}

const CODE = /^[A-Z][A-Z0-9_]{2,40}$/;
const LABEL = /^[A-Za-z[][A-Za-z\s[\]'’.,:()/-]{0,99}$/;
const ERROR_TYPE = /^[A-Za-z_$][\w$.]{0,60}$/;
const FUNCTION_NAME = /^[\w$.<>[\]#/* -]{1,120}$/;
const SOURCE_FILE = /^(node:[\w/]+|[\w@.+\-/()[\]~%:]+\.[cm]?[jt]sx?)$/;
const ROUTE = /^\/[\w\-/()[\].@]{0,200}$/;
const WORD = /^[A-Za-z][A-Za-z -]{0,40}$/;
const VERSION = /^[\w.+-]{1,40}$/;

/** Properties kept as they are when they match, and dropped otherwise. */
const PLAIN_PROPERTIES: Record<string, RegExp> = {
  // PostHog's own plumbing. The distinct id is random per page load or report.
  token: /^phc_\w+$/,
  distinct_id: /^[\w-]{1,64}$/,
  $lib: VERSION,
  $lib_version: VERSION,
  $exception_level: WORD,
  // Which browser it broke in - enough to reproduce a bug on someone's phone.
  $browser: WORD,
  $os: WORD,
  // Ours.
  runtime: WORD,
  route: ROUTE,
  route_type: WORD,
  digest: VERSION,
  error_code: CODE,
  logged_as: LABEL,
};

type Properties = Record<string, unknown>;

/** The only properties a report is sent with. Everything else is dropped. */
export function scrubErrorProperties(properties: Properties): Properties {
  const kept: Properties = {
    // No person profile and no location lookup, whatever the library was set to.
    $process_person_profile: false,
    $geoip_disable: true,
  };
  for (const [name, pattern] of Object.entries(PLAIN_PROPERTIES)) {
    const value = keepMatching(properties[name], pattern);
    if (value !== undefined) kept[name] = value;
  }
  if (typeof properties.$browser_version === "number") {
    kept.$browser_version = properties.$browser_version;
  }
  kept.$exception_list = asArray(properties.$exception_list).map(scrubException);
  return kept;
}

function scrubException(exception: Properties): Properties {
  const mechanism = asRecord(exception.mechanism);
  const stacktrace = asRecord(exception.stacktrace);
  return {
    type: keepMatching(exception.type, ERROR_TYPE) ?? "Error",
    value: scrubMessage(exception.value),
    mechanism: {
      type: keepMatching(mechanism.type, WORD) ?? "generic",
      handled: mechanism.handled === true,
      synthetic: mechanism.synthetic === true,
    },
    ...(Array.isArray(stacktrace.frames)
      ? { stacktrace: { type: "raw", frames: stacktrace.frames.map(asRecord).map(scrubFrame) } }
      : {}),
  };
}

/** Where in the code, and nothing else: no source lines, no local variables. */
function scrubFrame(frame: Properties): Properties {
  const kept: Properties = {
    platform: keepMatching(frame.platform, /^[a-z:]{1,30}$/),
    filename: scrubFilename(frame.filename),
    function: keepMatching(frame.function, FUNCTION_NAME) ?? "?",
    in_app: frame.in_app === true,
    chunk_id: keepMatching(frame.chunk_id, /^[\w-]{1,64}$/),
  };
  if (typeof frame.lineno === "number") kept.lineno = frame.lineno;
  if (typeof frame.colno === "number") kept.colno = frame.colno;
  return kept;
}

/** A frame in an inline script is named after the page's own URL, so only build files keep theirs. */
function scrubFilename(filename: unknown): string {
  if (typeof filename !== "string") return "(unknown)";
  const path = filename.split(/[?#]/)[0];
  if (/^https?:/.test(path) && !path.includes("/_next/static/")) return "(page)";
  return keepMatching(path, SOURCE_FILE) ?? "(unknown)";
}

function keepMatching(value: unknown, pattern: RegExp): string | undefined {
  return typeof value === "string" && pattern.test(value) ? value : undefined;
}

function asRecord(value: unknown): Properties {
  return typeof value === "object" && value !== null ? (value as Properties) : {};
}

function asArray(value: unknown): Properties[] {
  return Array.isArray(value) ? value.map(asRecord) : [];
}

/**
 * A cap on reports, so an outage (or a render loop) sends a handful rather than
 * thousands. `take()` says whether there is room for one more.
 */
export function createReportBudget(max: number, windowMs: number, now: () => number = Date.now) {
  let windowStart = now();
  let used = 0;
  return {
    take(): boolean {
      if (now() - windowStart >= windowMs) {
        windowStart = now();
        used = 0;
      }
      used += 1;
      return used <= max;
    },
  };
}
