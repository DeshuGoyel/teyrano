"""The YouTube fetch must use the API the installed library actually offers.

`fetch_youtube_transcript_data` called the static `YouTubeTranscriptApi.get_transcript`,
which does not exist in the installed `youtube-transcript-api>=1.x` (the class now
exposes instance `fetch`/`list`). Since the fabrication was removed, that meant the
feature failed *every* call with AttributeError -> TranscriptUnavailableError: honest,
but dead. The OpenAPI description still advertises YouTube ingestion, so the call site
must be migrated to the real API rather than the copy softened.

These tests pin the adapter contract without network: the service must call
`YouTubeTranscriptApi().fetch(video_id)` and convert the returned snippet objects
(`text`/`start`/`duration`) into the dict shape the chunking pipeline reads. A fetch
that still raises must surface as TranscriptUnavailableError, never as data.
"""

# R1 refocus: these tests exercise routes that register only when the module
# is in LABS_MODULES (youtube). Off = skipped, never silently green.
from labs_marks import need

import pytest

from app.services import youtube as yt

# R1: merged list - a plain reassignment would clobber the labs-module skipif.
pytestmark = [need('youtube'), pytest.mark.asyncio]


async def test_fetch_uses_instance_api_and_normalizes_snippets(monkeypatch):
    """Against the unfixed service this fails: it looks for a static get_transcript
    that the installed library does not have, so the stub's fetch is never called."""
    import youtube_transcript_api as yta

    class Snippet:
        def __init__(self, text, start, duration):
            self.text, self.start, self.duration = text, start, duration

    class FakeTranscript(list):
        pass

    class StubApi:
        calls = []

        def __init__(self, *a, **k):
            pass

        def fetch(self, video_id, *a, **k):
            StubApi.calls.append(video_id)
            return FakeTranscript([
                Snippet("hello world", 0.0, 2.5),
                Snippet("second line", 2.5, 3.0),
            ])

    monkeypatch.setattr(yta, "YouTubeTranscriptApi", StubApi)

    result = await yt.fetch_youtube_transcript_data("vid123")

    assert StubApi.calls == ["vid123"], "service did not call the instance fetch API"
    assert result == [
        {"text": "hello world", "start": 0.0, "duration": 2.5},
        {"text": "second line", "start": 2.5, "duration": 3.0},
    ], result


async def test_library_still_lacks_the_static_method_this_code_once_called():
    """Tripwire for the migration itself: if upstream re-adds a static
    get_transcript, the docstring's premise should be re-checked, not silently kept."""
    from youtube_transcript_api import YouTubeTranscriptApi as A

    assert not hasattr(A, "get_transcript")
    assert hasattr(A, "fetch")


async def test_fetch_failure_still_raises_transcript_unavailable(monkeypatch):
    """The migration must not reintroduce a fallback: a raising library call is
    still an honest TranscriptUnavailableError with no data returned."""
    import youtube_transcript_api as yta

    class BoomApi:
        def __init__(self, *a, **k):
            pass

        def fetch(self, video_id, *a, **k):
            raise RuntimeError("TimedOut: youtube refused the request")

    monkeypatch.setattr(yta, "YouTubeTranscriptApi", BoomApi)

    with pytest.raises(yt.TranscriptUnavailableError):
        await yt.fetch_youtube_transcript_data("deadvid")
