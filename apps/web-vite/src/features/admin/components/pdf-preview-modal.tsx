"use client";

import { Button } from "@/components/ui/button";
import { FileDown } from "lucide-react";
import { Modal } from "./admin-ui";

export function PdfPreviewModal({
  url,
  filename,
  onClose,
  onDownload,
}: {
  url: string;
  filename: string;
  onClose: () => void;
  onDownload: () => void;
}) {
  function download() {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    onDownload();
  }

  return (
    <Modal
      title="Vista previa del informe"
      description="Revisa el PDF antes de confirmar la descarga."
      onClose={onClose}
      wide
      className="report-preview-modal"
    >
      <iframe
        className="min-h-0 h-full w-full border-0"
        src={url}
        title="Vista previa del informe PDF"
      />
      <div className="-mx-5 -mb-5 flex items-center justify-end gap-2 border-t bg-background px-5 py-3 max-[540px]:-mx-3.5 max-[540px]:-mb-3.5 max-[540px]:px-3.5">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="button" onClick={download}>
          <FileDown /> Confirmar y descargar
        </Button>
      </div>
    </Modal>
  );
}
