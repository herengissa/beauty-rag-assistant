# Soft Beauty - Beauty-RAG Assistant

Soft Beauty is an educational prototype for Assignment 4: a beauty assistant that answers questions about skincare, haircare, makeup, and style using Retrieval-Augmented Generation (RAG).

Instead of letting a language model answer from general memory alone, the app retrieves relevant passages from a curated knowledge base in `data/sources/` and uses them as context for the response.

## Purpose

This project explores whether a RAG-based assistant can provide more grounded, practical, and safe answers than a regular LLM response without retrieval.

Main question:

- Can a beauty-focused assistant give better answers when it first searches through curated sources?

## Features

- Responsive "Soft Beauty" web app with sidebar navigation, dynamic background, animations, and source cards.
- Bilingual UI support: Swedish and English.
- Chat flow where the user's question is sent to `/api/chat`.
- Categories for `Skincare`, `Haircare`, `Makeup`, and `Style`.
- Two response modes: Q&A mode for factual answers and Recommendation mode for routine suggestions.
- Optional user profile with skin type, sensitivity, hair type, goals, budget, routine length, and experience level.
- Advanced settings for `top_k` and `temperature`.
- Voice input and autosuggestions in browsers that support them.
- Retrieved sources are displayed as visual cards so users can see what material the answer is based on.
- FastAPI serves both the API and the static frontend from the same app.
- Docker support for deployment on a DigitalOcean Droplet.

## Tech Stack

- Python, FastAPI, and Uvicorn
- HTML, CSS, and vanilla JavaScript
- LangChain, OpenAI API, OpenAI embeddings, and FAISS
- Docker for server deployment

## RAG Flow

1. Markdown and text files in `data/sources/` are loaded.
2. The documents are split into smaller overlapping chunks.
3. OpenAI embeddings are created and stored in a FAISS vector store.
4. When the user asks a question, relevant chunks are retrieved with similarity search.
5. The selected category is used to prioritize the most relevant source type.
6. The chat model receives the question, profile, response mode, and retrieved context.
7. The API returns both the answer and source excerpts to the frontend.

## Project Contents

- `api/main.py` - FastAPI app with `/api/health` and `/api/chat`.
- `src/rag_pipeline.py` - document loading, chunking, embeddings, FAISS, and prompts.
- `src/evaluate.py` - script for comparing baseline LLM answers with RAG answers.
- `static/` - frontend with UI, language support, chat, animations, and source cards.
- `static/images/` - images used in the hero section, background, and cards.
- `data/sources/` - curated knowledge base for skincare, haircare, makeup, style, ingredients, and products.
- `notebooks/beauty_rag_experiments.ipynb` - experiments and analysis during development.
- `Dockerfile` - production container.
- `DEPLOY.md` - step-by-step deployment guide for DigitalOcean.

## Local Setup

### 1. Create a virtual environment

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 2. Add environment variables

Create a `.env` file in the project root:

```bash
OPENAI_API_KEY=your_openai_key
CHAT_MODEL=gpt-4o-mini
EMBEDDING_MODEL=text-embedding-3-small
```

Optional variables:

```bash
DATA_SOURCES=data/sources
FRONTEND_DIST=static
CORS_ORIGINS=http://localhost:3000
```

### 3. Run the app

Run from the project root:

```bash
uvicorn api.main:app --reload --host 127.0.0.1 --port 8000
```

Then open:

- App: `http://127.0.0.1:8000`
- Health check: `http://127.0.0.1:8000/api/health`

Example questions:

- "What does niacinamide usually do?"
- "Suggest a simple routine for oily, acne-prone skin."
- "How can I reduce frizzy hair?"
- "How can I build a simple capsule wardrobe?"

## API

### `GET /api/health`

Returns the app status and the source directory currently in use.

### `POST /api/chat`

Accepts a question and optional configuration:

```json
{
  "question": "What does niacinamide help with?",
  "top_k": 4,
  "temperature": 0.2,
  "mode": "Q&A mode",
  "category": "Skincare",
  "profile": {
    "skin_type": "Oily",
    "sensitivity": "Medium",
    "hair_type": "Not sure",
    "goals": "Hydration, Simple routine",
    "budget": "Medium",
    "routine_length": "Minimal (2-3 steps)",
    "experience_level": "Beginner"
  }
}
```

The response contains:

- `answer` - the assistant's answer.
- `sources` - source names and excerpts from the retrieved chunks.

## Knowledge Base

Add your own `.md` or `.txt` files inside `data/sources/`.

Tips:

- Keep each file focused on one clear topic.
- Include sources and links directly in the text.
- Avoid medical claims that are not supported by the source material.
- Rebuild or restart the app after larger knowledge-base changes.

## Evaluation

`src/evaluate.py` is used to compare:

- Baseline LLM answers without retrieval.
- RAG answers with retrieved context.

Relevant evaluation dimensions include correctness, groundedness, helpfulness, and how well the answer handles uncertainty or safety risks.

## Deployment

Deployment will be done on **DigitalOcean** using a self-managed Droplet/VPS. The app runs as a Docker container where FastAPI listens on port `7860`, while the server exposes the app through port `80` or through a domain with HTTPS.

The full deployment guide is available in [`DEPLOY.md`](DEPLOY.md).

Quick version:

```bash
docker build -t beauty-rag .
docker run -d \
  --name beauty-rag \
  --restart unless-stopped \
  -p 80:7860 \
  --env-file .env \
  beauty-rag
```

## Repository Structure

```text
.
|-- api/
|   `-- main.py
|-- data/
|   `-- sources/
|-- notebooks/
|   `-- beauty_rag_experiments.ipynb
|-- src/
|   |-- evaluate.py
|   `-- rag_pipeline.py
|-- static/
|   |-- images/
|   |-- index.html
|   |-- app.js
|   |-- i18n.js
|   `-- *.css / *.js
|-- DEPLOY.md
|-- Dockerfile
|-- requirements.txt
`-- README.md
```

## Assignment Checklist

- [x] Clear topic and motivation.
- [x] Practical artifact as a web app.
- [x] RAG pipeline with a curated knowledge base.
- [x] Sources and source excerpts shown in the UI.
- [x] Evaluation script for comparing baseline and RAG.
- [x] Dockerfile for deployment.
- [x] Deployment planned on a self-managed DigitalOcean server.

## Important Notice

Soft Beauty is an educational prototype and does not replace medical advice. For serious skin, scalp, or health-related concerns, users should contact a healthcare professional.
