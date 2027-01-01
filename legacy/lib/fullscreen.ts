type FsDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
  webkitCancelFullScreen?: () => Promise<void> | void;
};

type FsElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  webkitRequestFullScreen?: () => Promise<void> | void;
};

function fsDocument(): FsDocument {
  return document as FsDocument;
}

function fsRoot(): FsElement {
  return document.documentElement as FsElement;
}

/** True when the page can enter element fullscreen. Standalone iOS PWAs report this as false. */
export function fullscreenSupported(): boolean {
  if (typeof document === "undefined") return false;
  const root = fsRoot();
  const doc = fsDocument();
  const canRequest =
    typeof root.requestFullscreen === "function" ||
    typeof root.webkitRequestFullscreen === "function" ||
    typeof root.webkitRequestFullScreen === "function";
  const canExit =
    typeof doc.exitFullscreen === "function" ||
    typeof doc.webkitExitFullscreen === "function" ||
    typeof doc.webkitCancelFullScreen === "function";
  if (!canRequest || !canExit) return false;
  const enabled = doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled;
  return enabled !== false;
}

export function isFullscreen(): boolean {
  if (typeof document === "undefined") return false;
  const doc = fsDocument();
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export async function toggleFullscreen(): Promise<void> {
  const root = fsRoot();
  const doc = fsDocument();
  if (isFullscreen()) {
    const exit = doc.exitFullscreen?.bind(doc) ?? doc.webkitExitFullscreen?.bind(doc) ?? doc.webkitCancelFullScreen?.bind(doc);
    await exit?.();
    return;
  }
  const request =
    root.requestFullscreen?.bind(root) ?? root.webkitRequestFullscreen?.bind(root) ?? root.webkitRequestFullScreen?.bind(root);
  await request?.();
}
