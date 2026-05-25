from __future__ import annotations

import csv
from pathlib import Path

from dotenv import load_dotenv
from langchain_openai import ChatOpenAI

from src.rag_pipeline import build_vector_store, get_answer_with_rag


load_dotenv()


def baseline_answer(question: str) -> str:
    llm = ChatOpenAI(model="gpt-4o-mini", temperature=0.2)
    prompt = f"""
You are a beauty assistant for skincare, haircare, makeup, and style.
Answer the user question clearly and safely.

Question:
{question}
""".strip()
    return llm.invoke(prompt).content


def run_eval(questions_path: Path, output_path: Path) -> None:
    vector_store = build_vector_store(Path("data/sources"))

    with questions_path.open("r", encoding="utf-8") as f:
        questions = [line.strip() for line in f if line.strip()]

    rows = []
    for q in questions:
        rag_result = get_answer_with_rag(q, vector_store=vector_store, top_k=4)
        base = baseline_answer(q)
        rows.append(
            {
                "question": q,
                "baseline_answer": base,
                "rag_answer": rag_result["answer"],
                "retrieved_sources": "; ".join([d.metadata.get("source", "unknown") for d in rag_result["documents"]]),
                "correctness_score_1_to_5": "",
                "groundedness_score_1_to_5": "",
                "helpfulness_score_1_to_5": "",
                "notes": "",
            }
        )

    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)

    print(f"Wrote evaluation template to {output_path}")


if __name__ == "__main__":
    questions_file = Path("data/eval_questions.txt")
    output_file = Path("data/eval_results.csv")

    if not questions_file.exists():
        questions_file.write_text(
            """What does niacinamide generally help with?\n"
            "I have dry and sensitive skin. Suggest a minimal routine.\n"
            "What can I do for frizzy hair in humid weather?\n"
            "What should I avoid mixing with strong exfoliants?\n"
            "Give me a simple day-to-night makeup strategy.\n""",
            encoding="utf-8",
        )
        print(f"Created starter questions at {questions_file}")

    run_eval(questions_file, output_file)
