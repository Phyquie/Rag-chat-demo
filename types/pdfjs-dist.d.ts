declare module 'pdfjs-dist' {
    export const GlobalWorkerOptions: {
        workerSrc: string;
    };
    export const version: string;

    export function getDocument(options: { data: ArrayBuffer | Uint8Array }): PDFDocumentLoadingTask;

    export interface PDFDocumentLoadingTask {
        promise: Promise<PDFDocumentProxy>;
    }

    export interface PDFDocumentProxy {
        numPages: number;
        getMetadata(): Promise<{ info: Record<string, any>; metadata?: any }>;
        getPage(pageNumber: number): Promise<PDFPageProxy>;
    }

    export interface PDFPageProxy {
        getTextContent(): Promise<PDFTextContent>;
    }

    export interface PDFTextContent {
        items: Array<PDFTextItem>;
    }

    export interface PDFTextItem {
        str?: string;
        [key: string]: any;
    }
}
