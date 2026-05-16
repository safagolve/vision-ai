"""
ChromaDB vector store manager.
Stores PDF document chunks as embeddings for semantic search.
"""

import os
import chromadb
from chromadb.utils.embedding_functions import SentenceTransformerEmbeddingFunction
from typing import List, Dict, Any

# Persist alongside the SQLite database
_DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "chroma_db")
_COLLECTION_NAME = "study_documents"

# all-MiniLM-L6-v2: fast, lightweight, good enough for semantic search
_ef = SentenceTransformerEmbeddingFunction(model_name="all-MiniLM-L6-v2")
_client = chromadb.PersistentClient(path=_DB_PATH)
_collection = _client.get_or_create_collection(
    name=_COLLECTION_NAME,
    embedding_function=_ef,
    metadata={"hnsw:space": "cosine"},
)


def _chunk_text(text: str, max_chars: int = 500, overlap: int = 50) -> List[str]:
    """Split text into overlapping chunks of ~max_chars characters."""
    # First split by paragraphs
    paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
    chunks: List[str] = []
    current = ""

    for para in paragraphs:
        if len(current) + len(para) + 2 <= max_chars:
            current = (current + "\n\n" + para).strip()
        else:
            if current:
                chunks.append(current)
            # If the paragraph itself is too long, split it by sentences/newlines
            if len(para) > max_chars:
                words = para.split()
                buf = ""
                for word in words:
                    if len(buf) + len(word) + 1 <= max_chars:
                        buf = (buf + " " + word).strip()
                    else:
                        if buf:
                            chunks.append(buf)
                        # carry overlap
                        buf = word
                if buf:
                    chunks.append(buf)
            else:
                current = para

    if current:
        chunks.append(current)

    # Add overlap: prepend tail of previous chunk to next chunk
    if len(chunks) > 1:
        overlapped = [chunks[0]]
        for i in range(1, len(chunks)):
            tail = chunks[i - 1][-overlap:] if len(chunks[i - 1]) > overlap else chunks[i - 1]
            overlapped.append((tail + " " + chunks[i]).strip())
        return overlapped

    return chunks


def store_document(filename: str, text: str) -> int:
    """
    Chunk and embed a document, storing it in ChromaDB.
    Replaces any previously stored chunks for the same filename.
    Returns the number of chunks stored.
    """
    # Remove old chunks for this file first (idempotent re-upload)
    try:
        existing = _collection.get(where={"filename": filename})
        if existing["ids"]:
            _collection.delete(ids=existing["ids"])
    except Exception:
        pass

    chunks = _chunk_text(text)
    if not chunks:
        return 0

    ids = [f"{filename}::chunk::{i}" for i in range(len(chunks))]
    metadatas = [{"filename": filename, "chunk_idx": i} for i in range(len(chunks))]

    _collection.add(documents=chunks, ids=ids, metadatas=metadatas)
    return len(chunks)


def search(query: str, n_results: int = 5, filenames: List[str] = None) -> List[Dict[str, Any]]:
    """
    Semantic search over stored document chunks.
    Optionally filter by a list of filenames.
    Returns list of {text, filename, chunk_idx, distance}.
    """
    total = _collection.count()
    if total == 0:
        return []

    n = min(n_results, total)
    kwargs: Dict[str, Any] = {"query_texts": [query], "n_results": n}

    if filenames:
        if len(filenames) == 1:
            kwargs["where"] = {"filename": filenames[0]}
        else:
            kwargs["where"] = {"filename": {"$in": filenames}}

    try:
        results = _collection.query(**kwargs)
    except Exception:
        return []

    output = []
    docs = results.get("documents", [[]])[0]
    metas = results.get("metadatas", [[]])[0]
    dists = results.get("distances", [[]])[0]

    for doc, meta, dist in zip(docs, metas, dists):
        output.append({
            "text": doc,
            "filename": meta.get("filename", ""),
            "chunk_idx": meta.get("chunk_idx", 0),
            "distance": round(dist, 4),
        })

    return output


def delete_document(filename: str) -> None:
    """Remove all chunks for a given filename."""
    try:
        existing = _collection.get(where={"filename": filename})
        if existing["ids"]:
            _collection.delete(ids=existing["ids"])
    except Exception:
        pass


def collection_stats() -> Dict[str, Any]:
    """Return basic stats about the vector store."""
    return {"total_chunks": _collection.count(), "db_path": _DB_PATH}
