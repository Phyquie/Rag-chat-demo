import { NextResponse } from "next/server";
import { Pinecone } from "@pinecone-database/pinecone";
import { PineconeStore } from "@langchain/pinecone";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { createStuffDocumentsChain } from "langchain/chains/combine_documents";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { createRetrievalChain } from "langchain/chains/retrieval";

export async function POST(req: Request): Promise<Response> {
    const { question }: { question: string } = await req.json();

    // Embeddings + Pinecone
    if (!process.env.GOOGLE_API_KEY) {
        throw new Error("GOOGLE_API_KEY environment variable is not set.");
    }
    const embeddings = new GoogleGenerativeAIEmbeddings({
        apiKey: process.env.GOOGLE_API_KEY,
        modelName: "embedding-001", // Gemini's embedding model
    });
    if (!process.env.PINECONE_API_KEY) {
        throw new Error("PINECONE_API_KEY environment variable is not set.");
    }
    if (!process.env.PINECONE_INDEX) {
        throw new Error("PINECONE_INDEX environment variable is not set.");
    }
    const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
    const index = pinecone.Index(process.env.PINECONE_INDEX);
    const vectorStore = await PineconeStore.fromExistingIndex(embeddings, {
        pineconeIndex: index,
        namespace: "pdf-chat",
    });

    // Retriever + LLM
    const retriever = vectorStore.asRetriever({ k: 1 });
    const llm = new ChatGoogleGenerativeAI({
        apiKey: process.env.GOOGLE_API_KEY,
        model: "gemini-2.5-flash", // Using Gemini Flash model
        temperature: 0,
    });

    const prompt = ChatPromptTemplate.fromMessages([
        ["system", "You are a helpful assistant. Use the following context to answer the user's question:\n\n{context}"],
        ["human", "{input}"]
    ]);
    const combineDocsChain = await createStuffDocumentsChain({
        llm,
        prompt
    });

    const rag = await createRetrievalChain({
        retriever,
        combineDocsChain,
    });

    const result: { answer: string; context: Array<{ metadata: any }> } = await rag.invoke({ input: question });

    return NextResponse.json({
        answer: result.answer,
        context: result.context.map((c) => c.metadata),
        model: "gemini-2.5-flash" // Adding model info for transparency
    });
}
