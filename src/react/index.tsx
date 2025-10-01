import React from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $generateHtmlFromNodes } from "@lexical/html";
import jsPDF from "jspdf";
import html2canvas from "html2canvas-pro";
import { Download } from "lucide-react";
import { ReactNode } from "react";

interface DownloadPDFPluginProps {
  filename?: string;
  children?: ReactNode;
  containerClassName?: string;
  containerWidth?: string;
  containerHeight?: string;
  containerPadding?: string;
  compression?: "NONE" | "FAST" | "MEDIUM" | "SLOW";
  iconSize?: number;
  iconColor?: string;
  iconStrokeWidth?: number;
}

export function DownloadPDFPlugin({
  filename = "document.pdf",
  children,
  containerClassName = "flex w-full justify-end",
  containerWidth = "816px",
  containerHeight = "1056px",
  containerPadding = "30px",
  compression = "SLOW",
  iconSize = 18,
  iconColor,
  iconStrokeWidth,
}: DownloadPDFPluginProps) {
  const [editor] = useLexicalComposerContext();

  const download = async () => {
    try {
      const htmlString = editor.getEditorState().read(() => {
        return $generateHtmlFromNodes(editor);
      });

      if (!htmlString || htmlString.trim() === '') {
        console.error('No content to export');
        return;
      }

      const pdfContainer = document.createElement("div");
      pdfContainer.style.width = containerWidth;
      pdfContainer.style.height = containerHeight;
      pdfContainer.style.left = "-10000px";
      pdfContainer.style.position = "fixed";
      pdfContainer.style.boxSizing = "border-box";
      pdfContainer.style.padding = containerPadding;
      pdfContainer.innerHTML = htmlString;

      document.body.appendChild(pdfContainer);
      await new Promise(requestAnimationFrame);

      try {
        const canvas = await html2canvas(pdfContainer, {
          windowWidth: pdfContainer.offsetWidth,
          scale: 3,
          logging: false,
        });

        if (!canvas || canvas.width === 0 || canvas.height === 0) {
          throw new Error('Failed to generate canvas from content');
        }

        const imgData = canvas.toDataURL("image/png");
        const pdf = new jsPDF({
          orientation: "portrait",
          format: "letter",
          unit: "pt",
        });

        const imgWidth = pdf.internal.pageSize.getWidth();
        const imgHeight = (canvas.height / canvas.width) * imgWidth;

        pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight, undefined, compression);
        pdf.save(filename);
      } finally {
        if (document.body.contains(pdfContainer)) {
          document.body.removeChild(pdfContainer);
        }
      }
    } catch (error) {
      console.error('Failed to export PDF:', error);
    }
  };

  return (
    <div className={containerClassName} onClick={download}>
      {children || (
        <button className="mr-2 mb-2 h-8 w-8 rounded-sm p-2 active:bg-gray-400">
          <Download
            size={iconSize}
            color={iconColor}
            strokeWidth={iconStrokeWidth}
          />
        </button>
      )}
    </div>
  );
}

export { exportToPdf } from "../core/exportToPdf.js";
export type { ExportToPdfOptions } from "../core/exportToPdf.js";
