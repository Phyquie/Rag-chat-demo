"use client";
import { useState } from "react";

type Message = {
  role: "user" | "bot";
  text: string;
};

export default function ChatBox() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState<string>("");

  async function sendMessage() {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: input }),
    });
    const data: { answer: string } = await res.json();

    setMessages((prev) => [
      ...prev,
      { role: "user", text: input },
      { role: "bot", text: data.answer },
    ]);
    setInput("");
  }

  return (
    <div>
      <div className="messages">
        {messages.map((m, i) => (
          <div key={i} className={m.role}>
            <b>{m.role}:</b> {m.text}
          </div>
        ))}
      </div>
      <input
        value={input}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setInput(e.target.value)}
        placeholder="Ask about the PDF..."
      />
      <button onClick={sendMessage}>Send</button>
    </div>
  );
}
