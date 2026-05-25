from __future__ import annotations

import os
from pathlib import Path
from typing import Iterable

from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.document_loaders import TextLoader
from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document
from langchain_openai import ChatOpenAI, OpenAIEmbeddings


def _load_documents(source_dir: Path) -> list[Document]:
    documents: list[Document] = []
    for path in sorted(source_dir.iterdir()):
        if path.suffix.lower() not in {".md", ".txt"}:
            continue
        loader = TextLoader(str(path), encoding="utf-8")
        loaded = loader.load()
        for doc in loaded:
            doc.metadata["source"] = path.name
        documents.extend(loaded)
    return documents


def _split_documents(documents: Iterable[Document]) -> list[Document]:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=700,
        chunk_overlap=120,
        separators=["\n\n", "\n", ". ", " ", ""],
    )
    return splitter.split_documents(list(documents))


def build_vector_store(source_dir: Path) -> FAISS:
    documents = _load_documents(source_dir)
    if not documents:
        raise ValueError("No documents found in data/sources. Add at least one .md or .txt file.")

    split_docs = _split_documents(documents)

    embedding_model = os.getenv("EMBEDDING_MODEL", "text-embedding-3-small")
    embeddings = OpenAIEmbeddings(model=embedding_model)

    return FAISS.from_documents(split_docs, embeddings)


CATEGORY_SOURCE_HINTS: dict[str, list[str]] = {
    "Skincare": ["skincare", "ingredient", "active_introduction", "active", "product"],
    "Haircare": ["haircare", "hair"],
    "Makeup": ["makeup"],
    "Style": ["style"],
}


def _docs_for_category(docs: list[Document], category: str | None, top_k: int) -> list[Document]:
    if not category or category not in CATEGORY_SOURCE_HINTS:
        return docs[:top_k]

    hints = CATEGORY_SOURCE_HINTS[category]
    filtered = [
        d
        for d in docs
        if any(h in str(d.metadata.get("source", "")).lower() for h in hints)
    ]
    chosen = filtered[:top_k] if filtered else docs[:top_k]
    return chosen


def get_answer_with_rag(
    question: str,
    vector_store: FAISS,
    top_k: int = 4,
    temperature: float = 0.2,
    mode: str | None = None,
    profile: dict[str, str] | None = None,
    category: str | None = None,
) -> dict:
    fetch_k = min(max(top_k * 4, top_k), 24)
    candidates = vector_store.similarity_search(question, k=fetch_k)
    retrieved_docs = _docs_for_category(candidates, category, top_k)

    context = "\n\n".join([d.page_content for d in retrieved_docs])

    model_name = os.getenv("CHAT_MODEL", "gpt-4o-mini")
    llm = ChatOpenAI(model=model_name, temperature=temperature)

    if mode and profile:
        if mode == "Recommendation mode":
            format_rules = """
Return your answer with these exact sections:
Morning:
- ...
Evening:
- ...
Weekly:
- ...
Warnings:
- ...
Why this fits the profile:
- ...
""".strip()
        else:
            format_rules = """
Return:
- Direct answer
- Practical next steps
- Warnings (if needed)
""".strip()

        category_line = f"\nFocus area: {category}\n" if category else ""
        prompt = f"""
You are a beauty assistant for skincare, haircare, makeup, and style.
Use ONLY the provided context to answer.
If context is insufficient, explicitly say what is missing and avoid guessing.
Be practical, concise, and safe.
{category_line}
Mode:
{mode}

User profile:
- Skin type: {profile.get("skin_type", "not specified")}
- Sensitivity: {profile.get("sensitivity", "not specified")}
- Hair type: {profile.get("hair_type", "not specified")}
- Primary goals: {profile.get("goals", "not specified")}
- Budget: {profile.get("budget", "not specified")}
- Routine length: {profile.get("routine_length", "not specified")}
- Experience level: {profile.get("experience_level", "not specified")}

Formatting rules:
{format_rules}

Question:
{question}

Context:
{context}
""".strip()
    else:
        category_line = f"Focus area: {category}\n\n" if category else ""
        prompt = f"""
You are a beauty assistant for skincare, haircare, makeup, and style.
Use ONLY the provided context to answer.
If context is insufficient, say what is missing and avoid guessing.
Keep answers practical, concise, and safe.

{category_line}Question:
{question}

Context:
{context}
""".strip()

    response = llm.invoke(prompt)
    return {"answer": response.content, "documents": retrieved_docs}
