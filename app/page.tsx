"use client";
import { useState } from "react";

export default function Home() {
  const [loading, setLoading] = useState<boolean>(false);

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const target = e.target as typeof e.target & {
      file: { files: FileList };
    };
    const file = target.file.files[0];
    const formData = new FormData();
    formData.append("file", file);

    setLoading(true);
    const res = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });
    const data: { message: string } = await res.json();
    setLoading(false);
    alert(data.message);
  }

  return (
    <form onSubmit={handleUpload}>
      <input type="file" name="file" accept="application/pdf" required />
      <button type="submit" disabled={loading}>
        {loading ? "Uploading..." : "Upload PDF"}
      </button>
    </form>
  );
}
