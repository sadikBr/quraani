import type { UpdateManifest } from './manifest';
export const updatesSupported = false;
export const installedBuild = () => 0;
export const downloaded = (_manifest: UpdateManifest | null) => false;
export class UpdateError extends Error {
  constructor(readonly issue: 'network' | 'storage' | 'damaged' | 'install') { super(issue); }
}
export async function download(_manifest: UpdateManifest, _onProgress: (share: number) => void, _signal: AbortSignal) { throw new UpdateError('install'); }
export async function install(_manifest: UpdateManifest) { throw new UpdateError('install'); }
