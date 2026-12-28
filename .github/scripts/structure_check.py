"""Frontend 코드 구조 검사. 규칙의 원본은 Docs의 conventions.md다.

레포 맨 위 폴더에서 실행한다: python .github/scripts/structure_check.py
import 별칭은 @/ 가 src/ 를 가리킨다고 본다.
"""
import posixpath
import re
import sys
from pathlib import Path

SOURCE = Path("src")
# conventions.md의 표와 같아야 한다.
FEATURES = {"auth", "room", "member", "place", "plan", "map", "history"}
IMPORT = re.compile(r"""(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["']([^"']+)["']""")
SERVER_CALL = re.compile(r"(?<![\w$.])(?:window\.|globalThis\.)?fetch\s*\(|\bnew\s+WebSocket\s*\(|\bfrom\s+[\"']axios[\"']")


def strip_comments(text):
    # 주소의 // 는 주석이 아니므로 남긴다
    return re.sub(r"/\*.*?\*/|(?<!:)//[^\n]*", "", text, flags=re.S)


def layer(path):
    """src 기준 경로를 (층, 기능 이름)으로 바꾼다."""
    parts = path.split("/")
    if parts[0] == "features":
        return "features", parts[1] if len(parts) > 1 else ""
    return ("shared", "") if parts[0] == "shared" else ("app", "")


def check_file(rel, text):
    text = strip_comments(text)
    me, feature = layer(rel)
    errors = []
    parts = rel.split("/")
    if len(parts) > 1 and parts[0] not in ("app", "features", "shared"):
        errors.append(f"src/{parts[0]} 폴더는 쓰지 않습니다. app, features, shared 중 한 곳에 두세요.")
    if me == "features" and (len(parts) < 3 or feature not in FEATURES):
        errors.append("conventions.md의 표에 있는 기능 폴더 안에 두세요. 새 기능이면 표와 이 검사에 먼저 더해 주세요.")
    for target in IMPORT.findall(text):
        if target.startswith("@/"):
            path = posixpath.normpath(target[2:])
        elif target.startswith("."):
            path = posixpath.normpath(posixpath.join(posixpath.dirname(rel), target))
        else:
            continue
        if path.startswith(".."):
            continue  # src 밖의 파일
        other, other_feature = layer(path)
        if me == "shared" and other != "shared":
            errors.append(f"shared에서 {target}를 import할 수 없습니다.")
        elif me == "features" and other == "app":
            errors.append(f"기능에서 화면({target})을 import할 수 없습니다.")
        elif me == "features" and other == "features" and feature != other_feature:
            errors.append(f"{feature} 기능에서 다른 기능({target})을 import합니다. app에서 합치거나 shared로 옮기세요.")
    if not rel.startswith("shared/api/") and SERVER_CALL.search(text):
        errors.append("서버 호출과 WebSocket은 shared/api에서만 합니다.")
    return errors


def main():
    if not SOURCE.is_dir():
        print("::error::코드는 src 폴더 안에 둡니다. Next.js 앱을 src 폴더를 쓰도록 만들어 주세요.")
        return 1
    count, files = 0, [f for f in sorted(SOURCE.rglob("*"))
                       if f.suffix in (".ts", ".tsx", ".js", ".jsx", ".mjs")
                       and not re.search(r"\.(test|spec)\.\w+$", f.name)]
    for file in files:
        for error in check_file(file.relative_to(SOURCE).as_posix(), file.read_text(encoding="utf-8")):
            count += 1
            print(f"::error file={file.as_posix()}::{file.as_posix()}: {error}")
    print(f"구조 검사: 파일 {len(files)}개, 오류 {count}개")
    return 1 if count else 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
