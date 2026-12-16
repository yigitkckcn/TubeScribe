"""Transkripti zaman damgalı bölümlere ayırarak özetler."""
import json
from typing import Callable, List, Tuple

Line = Tuple[float, str]  # (başlangıç saniyesi, metin)

# Tek bir yapay zeka isteğine sığdırılan transkript miktarı (karakter)
CHUNK_CHARS = 25000


def split_chunks(lines: List[Line], max_chars: int = CHUNK_CHARS) -> List[List[Line]]:
    """Transkripti satırları bölmeden, hiçbirini atlamadan parçalara ayırır."""
    chunks: List[List[Line]] = []
    current: List[Line] = []
    size = 0
    for start, text in lines:
        if current and size + len(text) > max_chars:
            chunks.append(current)
            current, size = [], 0
        current.append((start, text))
        size += len(text)
    if current:
        chunks.append(current)
    return chunks


def _chunk_prompt(chunk: List[Line]) -> str:
    body = "\n".join(f"[{int(start)}] {text}" for start, text in chunk)
    return (
        "Aşağıda bir YouTube videosunun transkriptinden bir kesit var. Her satırın başındaki "
        "köşeli parantez içindeki sayı, o satırın videoda başladığı saniyedir.\n"
        "Kesiti konu değişimlerine göre bölümlere ayır ve Türkçe özetle. Yalnızca şu biçimde "
        "geçerli bir JSON döndür, başka hiçbir şey yazma:\n"
        '{"overview": "kesitin 2-3 cümlelik özeti", "chapters": [{"start": 0, '
        '"title": "kısa bölüm başlığı", "points": ["önemli nokta"]}]}\n'
        "start, bölümün başladığı satırdaki sayı olmalı. Metinlerde Markdown kullanma.\n\n"
        f"Transkript:\n{body}"
    )


def _parse(reply: str, chunk: List[Line]) -> Tuple[str, list]:
    # Modeller JSON'u bazen ``` blokları veya açıklama arasında döndürür
    data = json.loads(reply[reply.find("{"):reply.rfind("}") + 1])
    first, last = chunk[0][0], chunk[-1][0]
    chapters = [
        {
            # Modelin uydurduğu zamanlar kesitin dışına taşmasın
            "start": min(max(float(c["start"]), first), last),
            "title": str(c["title"]),
            "points": [str(p) for p in c.get("points", [])],
        }
        for c in data["chapters"]
    ]
    return str(data.get("overview", "")), chapters


def build_summary(
    lines: List[Line],
    generate: Callable[[str], str],
    max_chars: int = CHUNK_CHARS,
) -> dict:
    """generate(prompt) -> metin. Dönüş: {"overview": str, "chapters": [...]}"""
    overviews, chapters = [], []
    for chunk in split_chunks(lines, max_chars):
        prompt = _chunk_prompt(chunk)
        for attempt in range(2):
            reply = generate(prompt)
            try:
                overview, parsed = _parse(reply, chunk)
                break
            except (ValueError, KeyError, TypeError, AttributeError) as exc:
                if attempt == 1:
                    raise ValueError("Yapay zeka yanıtı okunamadı, lütfen tekrar deneyin.") from exc
        overviews.append(overview)
        chapters.extend(parsed)

    if len(overviews) > 1:
        overview = generate(
            "Aşağıda bir videonun ardışık kesitlerinin özetleri var. Videonun tamamını anlatan "
            "3-5 cümlelik tek bir Türkçe özet yaz. Markdown kullanma.\n\n" + "\n".join(overviews)
        ).strip()
    else:
        overview = overviews[0] if overviews else ""

    chapters.sort(key=lambda c: c["start"])
    return {"overview": overview, "chapters": chapters}
