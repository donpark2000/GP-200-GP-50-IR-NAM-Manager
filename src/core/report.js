// The link to GitHub's form for a new issue, filled in with what the app knows.
// The user writes the rest, drags in the saved log and presses Create: the app
// sends nothing. From the GP-200 & GP-50 Patch Manager, made smaller.

const NEW_ISSUE = "https://github.com/donpark2000/GP-200-GP-50-IR-NAM-Manager/issues/new";
const MAX_URL = 6000; // characters; GitHub refuses links over about 8,000

/** "Microsoft Edge 160 on Windows", or the user agent. Browsers list a made-up brand on purpose, and Chromium beside the real name. */
export function browserSummary(uaData, userAgent) {
  const brands = (uaData?.brands ?? []).filter((b) => !/not.?a.?brand/i.test(b.brand));
  const brand = brands.find((b) => b.brand !== "Chromium") ?? brands[0];
  return brand ? `${brand.brand} ${brand.version} on ${uaData.platform || "unknown system"}` : userAgent;
}

/**
 * @param logFile the name of the log just saved
 * @param pedals what the connected pedals said they are, e.g. ["GP-50, firmware 1.1.0"]
 */
export function issueUrl({ version, browser, pedals, lastError, logFile }, maxError = 1000) {
  const error = lastError?.split("\n")[0].trim().slice(0, maxError);
  const body = [
    "### What I was doing", "", "", "### What happened", "", "", "### Pedal model and firmware", pedals.join("; ") || "(for example: GP-200, firmware 1.8.0)", "",
    "### Log", `Drag the file the app just saved (${logFile}) here. It shows the names of your files, and this issue is public.`, "",
    "### Filled in by the app", `- Version: ${version}`, `- Browser: ${browser}`, `- Last error: ${error || "none"}`, "",
  ].join("\n");
  const url = `${NEW_ISSUE}?title=${encodeURIComponent("Problem: ")}&body=${encodeURIComponent(body)}`;
  return url.length > MAX_URL && maxError ? issueUrl({ version, browser, pedals, lastError, logFile }, maxError >> 1) : url;
}
