"""Frontend 코드 구조 검사 중 Steiger(npm run fsd)가 보지 않는 것. 규칙의 원본은 Docs의 conventions.md다.

레포 맨 위 폴더에서 실행한다: python .github/scripts/structure_check.py
import 별칭은 @/ 가 src/ 를 가리킨다고 본다.
"""
import posixpath
import re
import sys
from pathlib import Path

LAYERS = ("_app", "_pages", "widgets", "features", "entities", "shared")
IMPORT = re.compile(r"""(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["']([^"']+)["']""")
SERVER_CALL = re.compile(r"(?<![\w$.])(?:window\.|globalThis\.)?fetch\s*\(|\bnew\s+WebSocket\s*\(|\bfrom\s+[\"']axios[\"']")


def strip_comments(text):
    # 주소의 // 는 주석이 아니므로 남긴다
    return re.sub(r"/\*.*?\*/|(?<!:)//[^\n]*", "", text, flags=re.S)


def check_file(path, text):
    """path는 레포 기준 경로다. 예: src/features/login/index.ts, app/login/page.tsx"""
    text = strip_comments(text)
    errors = []
    parts = path.split("/")
    if parts[0] == "src" and (len(parts) < 3 or parts[1] not in LAYERS):
        errors.append(f"src 아래에는 {', '.join(LAYERS)} 폴더만 둡니다. 주소는 맨 위의 app 폴더에 둡니다.")
    if parts[0] == "app":
        for target in IMPORT.findall(text):
            if target.startswith("@/"):
                target_path = posixpath.normpath("src/" + target[2:])
            elif target.startswith("."):
                target_path = posixpath.normpath(posixpath.join(posixpath.dirname(path), target))
            else:
                continue
            if target_path.startswith("src/") and target_path.split("/")[1] not in ("_app", "_pages"):
                errors.append(f"app에서 {target}를 import합니다. app은 _app과 _pages만 연결합니다.")
    if not path.startswith("src/shared/api/") and SERVER_CALL.search(text):
        errors.append("서버를 부르는 함수와 WebSocket은 shared/api에만 둡니다.")
    return errors


def main():
    if not Path("src").is_dir() or not Path("app").is_dir():
        print("::error::주소는 app 폴더에, 나머지 코드는 src 폴더에 둡니다.")
        return 1
    count, files = 0, [f for root in ("app", "src") for f in sorted(Path(root).rglob("*"))
                       if f.suffix in (".ts", ".tsx", ".js", ".jsx", ".mjs")
                       and not re.search(r"\.(test|spec)\.\w+$", f.name)]
    for file in files:
        for error in check_file(file.as_posix(), file.read_text(encoding="utf-8")):
            count += 1
            print(f"::error file={file.as_posix()}::{file.as_posix()}: {error}")
    print(f"구조 검사: 파일 {len(files)}개, 오류 {count}개")
    return 1 if count else 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
