import { LexicalEditor } from "lexical";
import { $generateHtmlFromNodes } from "@lexical/html";
import jsPDF from "jspdf";
import html2canvas from "html2canvas-pro";

export interface ExportToPdfOptions {
  filename?: string;
  containerWidth?: string;
  containerHeight?: string;
  containerPadding?: string;
  orientation?: "portrait" | "landscape";
  format?: string | number[];
  scale?: number;
  compression?: "NONE" | "FAST" | "MEDIUM" | "SLOW";
}

export async function exportToPdf(
  editor: LexicalEditor,
  options: ExportToPdfOptions = {}
): Promise<void> {
  const {
    filename = "document.pdf",
    containerWidth = "816px",
    containerHeight = "1056px",
    containerPadding = "30px",
    orientation = "portrait",
    format = "letter",
    scale = 3,
    compression = "SLOW",
  } = options;

  let pdfContainer: HTMLDivElement | null = null;

  try {
    // Extract HTML from editor
    const htmlString = editor.getEditorState().read(() => {
      return $generateHtmlFromNodes(editor);
    });

    if (!htmlString || htmlString.trim() === '') {
      throw new Error('No content to export');
    }

    // Create temporary container
    pdfContainer = document.createElement("div");
    pdfContainer.style.width = containerWidth;
    pdfContainer.style.height = containerHeight;
    pdfContainer.style.left = "-10000px";
    pdfContainer.style.position = "fixed";
    pdfContainer.style.boxSizing = "border-box";
    pdfContainer.style.padding = containerPadding;
    pdfContainer.innerHTML = htmlString;

    document.body.appendChild(pdfContainer);
    await new Promise(requestAnimationFrame);

    // Convert to canvas
    const canvas = await html2canvas(pdfContainer, {
      windowWidth: pdfContainer.offsetWidth,
      scale,
      logging: false,
    });

    if (!canvas || canvas.width === 0 || canvas.height === 0) {
      throw new Error('Failed to generate canvas from content');
    }

    // Generate PDF
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF({
      orientation,
      format,
      unit: "pt",
    });

    const imgWidth = pdf.internal.pageSize.getWidth();
    const imgHeight = (canvas.height / canvas.width) * imgWidth;

    pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight, undefined, compression);

    // Download
    pdf.save(filename);
  } catch (error) {
    throw new Error(`Failed to export PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
  } finally {
    // Cleanup
    if (pdfContainer && document.body.contains(pdfContainer)) {
      document.body.removeChild(pdfContainer);
    }
  }
}
