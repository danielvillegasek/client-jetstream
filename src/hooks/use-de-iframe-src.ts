import { useEffect, useState } from "react";

import { deUtf8BlobUrl } from "@/lib/de/public-document";

/** Keeps iframe `src` on a UTF-8 blob; delays revoke so first paint / tab swaps stay valid. */
export function useDeIframeSrc(htmlDocument: string): string {
  const [src, setSrc] = useState("");
  useEffect(() => {
    if (!htmlDocument) {
      setSrc("");
      return;
    }
    const url = deUtf8BlobUrl(htmlDocument);
    setSrc(url);
    return () => {
      // Immediate revoke races React assigning the next blob → blank until remount.
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    };
  }, [htmlDocument]);
  return src;
}
