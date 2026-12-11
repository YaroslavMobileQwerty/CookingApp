// Deno loads `unpdf` from npm (deno.json); the app's node_modules does not have it, so the type
// check sees only what `index.ts` uses: pdf.js's document and its pages' text.
declare module 'unpdf' {
  export interface PDFTextItem {
    str: string;
    hasEOL: boolean;
  }
  export interface PDFPageProxy {
    getTextContent: () => Promise<{ items: (PDFTextItem | { type: string })[] }>;
  }
  export interface PDFDocumentProxy {
    numPages: number;
    getPage: (pageNumber: number) => Promise<PDFPageProxy>;
  }
  export function getDocumentProxy(source: Uint8Array): Promise<PDFDocumentProxy>;
}
