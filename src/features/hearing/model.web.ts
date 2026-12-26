export const MODEL_MB = 36;
export class ModelError extends Error { constructor(readonly issue: 'network' | 'storage' | 'damaged') { super(issue); } }
/** Listening is in the Android app only (`listener.ts`). */
export const modelFolder = (): string | null => null;
export const downloadModel = async (_onProgress: (share: number) => void, _signal: AbortSignal): Promise<void> => { throw new ModelError('network'); };
export const removeModel = () => {};
