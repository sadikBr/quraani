/** The web app sends no crash reports (it is a way to look at the app while making it). */
export const crashReportsSupported = false;
export function noteScreen(_path: string) {}
export function reportError(_error: unknown, _options?: { fatal?: boolean }) {}
export async function sendReports() {}
export function installCrashReporter() {}
export function setCrashReports(_enabled: boolean) {}
export const useCrashReports = () => false;
