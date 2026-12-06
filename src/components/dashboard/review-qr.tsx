"use client";

import { Download } from "lucide-react";
import { useTranslations } from "next-intl";
import QRCode from "qrcode";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";

export function ReviewQr({ url }: { url: string }) {
  const t = useTranslations("reviews");
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvas.current) {
      void QRCode.toCanvas(canvas.current, url, { margin: 1, width: 240 });
    }
  }, [url]);

  function download() {
    if (!canvas.current) return;
    const link = document.createElement("a");
    link.href = canvas.current.toDataURL("image/png");
    link.download = "review-qr.png";
    link.click();
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <canvas ref={canvas} className="border-border rounded-xl border" />
      <Button variant="secondary" onClick={download}>
        <Download className="size-4" aria-hidden="true" />
        {t("downloadQr")}
      </Button>
    </div>
  );
}
