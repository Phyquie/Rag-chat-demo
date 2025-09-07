import { NextResponse } from "next/server";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { Pinecone } from "@pinecone-database/pinecone";
import { PineconeStore } from "@langchain/pinecone";
import { PdfReader } from "pdfreader";


export async function POST(req: Request): Promise<Response> {
    try {
        const formData = await req.formData();
        const file = formData.get("file") as File;

        if (!file) {
            return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
        }

        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        let extractedText = "";

        await new Promise<void>((resolve, reject) => {
            new PdfReader().parseBuffer(buffer, (err, item) => {
                if (err) {
                    reject(err);
                } else if (!item) {
                    resolve(); // end of parsing
                } else if (item.text) {
                    extractedText += item.text + " ";
                }
            });
        });
        console.log("extractedText:", extractedText);

        const splitter = new RecursiveCharacterTextSplitter({
            chunkSize: 1000,
            chunkOverlap: 200,
        });

        const docs = await splitter.createDocuments([extractedText]);
        console.log("Number of chunks created:", docs.length);

        // Create embeddings using Google Gemini
        if (!process.env.GOOGLE_API_KEY) {
            throw new Error("GOOGLE_API_KEY environment variable is not set.");
        }
        const embeddings = new GoogleGenerativeAIEmbeddings({
            apiKey: process.env.GOOGLE_API_KEY,
            modelName: "embedding-001",

        });
        const testVector = await embeddings.embedQuery("Hello World!");
        console.log("Test vector length:", testVector.length);

        // Connect Pinecone
        if (!process.env.PINECONE_API_KEY) {
            throw new Error("PINECONE_API_KEY environment variable is not set.");
        }
        if (!process.env.PINECONE_INDEX) {
            throw new Error("PINECONE_INDEX environment variable is not set.");
        }
        const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
        const index = pinecone.Index(process.env.PINECONE_INDEX);

        // Store in Pinecone
        await PineconeStore.fromDocuments(docs, embeddings, {
            pineconeIndex: index,
            namespace: "pdf-chat",
        });

        return NextResponse.json({ success: true, message: "PDF uploaded & indexed with Gemini!" });
    } catch (error) {
        console.error("Error processing PDF:", error);
        return NextResponse.json({
            success: false,
            message: "Failed to process PDF",
            error: error instanceof Error ? error.message : String(error)
        }, { status: 500 });
    }

}
