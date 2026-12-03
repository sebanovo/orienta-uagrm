import { getDocument, PDFWorker } from "pdfjs-dist";
import type { PDFPageProxy } from "pdfjs-dist";
import TrabajadorPdf from "pdfjs-dist/build/pdf.worker.min.mjs?worker";

// Un solo worker para todos los planos.
let worker: PDFWorker | null = null;

/** Carga la primera página. `cerrar` libera el documento. */
export function abrirPdf(url: string): {
  pagina: Promise<PDFPageProxy>;
  cerrar: () => void;
} {
  // Los tipos de pdfjs declaran `port` como null, pero recibe un Worker.
  worker ??= new PDFWorker({ port: new TrabajadorPdf() as unknown as null });
  const tarea = getDocument({ url, worker });
  return {
    pagina: tarea.promise.then((documento) => documento.getPage(1)),
    cerrar: () => void tarea.destroy(),
  };
}

export type { PDFPageProxy };
