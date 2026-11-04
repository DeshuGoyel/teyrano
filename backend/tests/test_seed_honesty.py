"""The demo seed may create fixtures, but it must not fabricate a SOURCE.

seed_data.py once planted a YouTube "knowledge" row pointing at a real, viewable
video (Rick Astley, id dQw4w9GxQ... the rickroll) marked INDEXED, with a
hand-written transcript ("[0.0s] Exploring pgvector vs dedicated vector
databases ...") and a timestamped chunk (45s-72s) whose text was invented. None
of that was ever fetched from the video, and the live service
app/services/youtube.py correctly refuses to invent a transcript it cannot read
(it raises TranscriptUnavailableError). So the seed was the one place that still
committed the worst failure mode in the honesty contract: a fabricated citation
wearing a real external URL, plus a report line advertising "1 video transcript"
that no record backed.

The seed must describe only what it actually creates. These assertions read the
seed source (the same source-scan convention design_audit.py uses for shipped
copy) and fail if the fabricated YouTube fixture or its unbacked count claim
comes back. To re-add a video demo legitimately, feed it through the real
ingestion service — do not hand-author its transcript.
"""
import os
import re

SEED = os.path.normpath(
    os.path.join(os.path.dirname(__file__), "..", "app", "seeds", "seed_data.py")
)
src = open(SEED, encoding="utf-8").read()


def test_seed_does_not_fabricate_a_video_transcript():
    assert "Transcript(" not in src, (
        "seed hand-fabricates a Transcript row; only the real ingestion service may "
        "create a transcript, and only from a fetched caption"
    )
    assert "timestamp_start" not in src, (
        "seed plants a timestamped video chunk it never fetched from the source"
    )
    assert 'type="youtube"' not in src, (
        "seed creates a youtube Document marked INDEXED; a real video must be ingested "
        "by the service, not planted as if a transcript had been extracted"
    )


def test_seed_report_counts_match_what_the_seed_actually_creates():
    m = re.search(r"(\d+)\s+documents,\s*(\d+)\s+indexed chunks", src)
    assert m, "the seeded report must state resource counts the seed is backed by"
    docs_claim, chunks_claim = int(m.group(1)), int(m.group(2))

    created_docs = len(re.findall(r"Document\(", src))
    created_chunks = len(re.findall(r"Chunk\(", src))
    assert docs_claim == created_docs, (
        f"report advertises {docs_claim} documents but the seed creates {created_docs}"
    )
    assert chunks_claim == created_chunks, (
        f"report advertises {chunks_claim} chunks but the seed creates {created_chunks}"
    )
    # The report must not claim a POSITIVE count of video transcripts the seed does
    # not create. An honest disclaimer ("no video transcript is fabricated") is fine;
    # a number in front of "video transcript" ("1 video transcript") is the old lie.
    assert re.search(r"\d+\s+video transcript", src) is None, (
        "report claims a count of video transcripts the seed does not create"
    )
