/**
 * Share a generated PNG data URL using the native mobile share sheet (WeChat / Xiaohongshu / etc.).
 * Falls back cleanly to downloading the PNG when Web Share with files is unsupported.
 */
export async function shareOrDownloadPng(
  dataUrl: string,
  filename: string,
  title: string
): Promise<'shared' | 'downloaded'> {
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const file = new File([blob], filename, { type: 'image/png' });

    if (
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({
        files: [file],
        title,
        text: `${title} · SipLog 一杯一记`,
      });
      return 'shared';
    }
  } catch (err) {
    // If user canceled native share sheet, don't trigger a surprise download
    if (err instanceof Error && err.name === 'AbortError') {
      return 'shared';
    }
  }

  const a = document.createElement('a');
  a.download = filename;
  a.href = dataUrl;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return 'downloaded';
}
