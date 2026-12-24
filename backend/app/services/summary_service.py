
import re
from functools import lru_cache

from transformers import (
    AutoTokenizer,
    AutoModelForSeq2SeqLM,
    pipeline,
)


MODEL_NAME = "sshleifer/distilbart-cnn-12-6"


@lru_cache(maxsize=1)
def get_summarizer():
    """
    Explicitly load the trusted legacy PyTorch checkpoint.
    """

    tokenizer = AutoTokenizer.from_pretrained(
        MODEL_NAME,
        force_download=False,
    )

    model = AutoModelForSeq2SeqLM.from_pretrained(
        MODEL_NAME,
        weights_only=False,
        use_safetensors=False,
        force_download=False,
    )

    return pipeline(
        task="summarization",
        model=model,
        tokenizer=tokenizer,
        device=-1,
    )


def split_into_chunks(text: str, max_words: int = 650):

    sentences = re.split(r"(?<=[.!?])\s+", text.strip())

    chunks = []
    current_chunk = []
    current_words = 0

    for sentence in sentences:

        sentence = sentence.strip()

        if not sentence:
            continue

        word_count = len(sentence.split())

        if current_chunk and current_words + word_count > max_words:

            chunks.append(" ".join(current_chunk))

            current_chunk = []
            current_words = 0

        current_chunk.append(sentence)
        current_words += word_count

    if current_chunk:
        chunks.append(" ".join(current_chunk))

    return chunks


def summarize_text(text: str) -> str:

    cleaned_text = re.sub(r"\s+", " ", text).strip()

    if not cleaned_text:
        return "No review content is available to summarize."

    if len(cleaned_text.split()) < 30:
        return (
            "There are not enough words in the available reviews "
            "to generate a meaningful summary."
        )

    summarizer = get_summarizer()

    chunks = split_into_chunks(cleaned_text)

    chunk_summaries = []

    for chunk in chunks:

        if len(chunk.split()) < 30:
            chunk_summaries.append(chunk)
            continue

        result = summarizer(
            chunk,
            max_length=120,
            min_length=15,
            do_sample=False,
            truncation=True,
        )

        chunk_summaries.append(
            result[0]["summary_text"].strip()
        )

    combined_summary = " ".join(chunk_summaries)

    if (
        len(chunk_summaries) > 1
        and len(combined_summary.split()) >= 30
    ):

        final_result = summarizer(
            combined_summary,
            max_length=150,
            min_length=25,
            do_sample=False,
            truncation=True,
        )

        return final_result[0]["summary_text"].strip()

    return combined_summary
