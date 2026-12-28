"""PR 규칙 검사. 세 레포에 같은 파일을 둔다. 원본은 Docs 레포의 이 파일이다.

작업 PR은 develop으로, main에는 develop만 합친다.
막는 것: develop이 아닌 브랜치에서 main으로 가는 PR, 정해진 모양이 아닌 브랜치 이름, 이슈 링크가 없는 본문, 이슈를 자동으로 닫는 말,
비밀값, 이미 합쳐진 DB 마이그레이션의 수정.
develop에서 main으로 가는 PR은 브랜치 이름과 이슈 링크를 보지 않는다.

환경변수: BASE_REF, HEAD_REF, TITLE, BODY, BASE_SHA, HEAD_SHA
비밀값은 흔한 모양만 찾는다. 통과해도 비밀값이 없다는 보장은 아니다.
"""
import os
import re
import subprocess
import sys

MIGRATIONS = "src/main/resources/db/migration/"
BRANCH = re.compile(r"(feature|fix|docs|chore)/\d+-\S+")
CLOSING = re.compile(
    r"(?<![A-Za-z0-9_])(close[sd]?|fix(e[sd])?|resolve[sd]?):?\s+"
    r"([\w.-]+/[\w.-]+)?(#\d+|https://github\.com/\S+/issues/\d+)", re.I)
ISSUE = re.compile(r"#\d+|/issues/\d+")
SECRET_FILE = re.compile(r"(\.env(\..+)?|.+\.(pem|key|p12|pfx|jks)|id_(rsa|ed25519))", re.I)
SECRET_VALUE = re.compile(
    r"-----BEGIN [A-Z ]*PRIVATE KEY-----|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{36,}"
    r"|github_pat_[A-Za-z0-9_]{40,}|xox[abprs]-[A-Za-z0-9-]{10,}")
CONFIG_FILE = re.compile(r"application[^/]*\.(ya?ml|properties)")
# 설정 파일에는 ${환경변수}만 허용한다
CONFIG_SECRET = re.compile(
    r"(password|secret|api[-_]?key|service[-_]?key)[\w-]*\s*[:=]\s*(?![\"']?\$\{)[^\s#]", re.I)
VERSION = re.compile(r"V(\d+)__\w+\.sql")


def git(*args):
    return subprocess.run(["git", "-c", "core.quotepath=false", *args],
                          check=True, capture_output=True, encoding="utf-8", errors="replace").stdout


def check_text(base, branch, title, body):
    body = re.sub(r"<!--.*?-->", "", body, flags=re.S)
    errors = []
    release = base == "main" and branch == "develop"
    if base == "main" and not release:
        errors.append("main에는 develop만 합칩니다. PR의 base를 develop으로 바꿔 주세요.")
    if not release and not BRANCH.fullmatch(branch):
        errors.append(f"브랜치 이름은 feature/이슈번호-짧은-이름 모양이어야 합니다. "
                      f"feature, fix, docs, chore를 쓸 수 있습니다. 지금: {branch}")
    if not release and not ISSUE.search(body):
        errors.append("PR 본문의 「관련 이슈」에 Docs 이슈 번호나 링크를 적어 주세요.")
    if CLOSING.search(title) or CLOSING.search(body):
        errors.append("Closes, Fixes, Resolves를 쓰지 않습니다. "
                      "화면에서 완료 조건을 확인한 뒤 이슈를 직접 닫습니다.")
    return errors


def check_secrets(base, head):
    errors = []
    names = git("diff", "--name-only", "--no-renames", "--diff-filter=AM", "-z", f"{base}...{head}")
    for path in filter(None, names.split("\0")):
        name = path.rsplit("/", 1)[-1]
        if SECRET_FILE.fullmatch(name) and name != ".env.example":
            errors.append(f"{path}: 비밀값이 담길 수 있는 파일입니다. 커밋에서 빼 주세요.")
        diff = git("diff", "-U0", "--no-renames", f"{base}...{head}", "--", path)
        added = [line[1:] for line in diff.splitlines()
                 if line.startswith("+") and not line.startswith("+++ ")]
        if any(SECRET_VALUE.search(line) for line in added):
            errors.append(f"{path}: 토큰이나 비밀키가 들어 있습니다. 지우고 그 키를 새로 발급받으세요.")
        if CONFIG_FILE.fullmatch(name) and any(CONFIG_SECRET.search(line) for line in added):
            errors.append(f"{path}: 비밀번호나 키를 직접 적었습니다. 환경변수로 바꿔 주세요.")
    return errors


def check_migrations(base, head):
    """Backend 레포에만 이 폴더가 있다. 다른 레포에서는 아무것도 하지 않는다."""
    errors = []
    before = set(filter(None, git("ls-tree", "-r", "--name-only", "-z", base, "--", MIGRATIONS).split("\0")))
    changes = git("diff", "--name-status", "--no-renames", "-z", f"{base}...{head}", "--", MIGRATIONS)
    parts = [p for p in changes.split("\0") if p]
    last = max((int(m[1]) for p in before if (m := VERSION.fullmatch(p[len(MIGRATIONS):]))), default=0)
    added = []
    for status, path in zip(parts[::2], parts[1::2]):
        name = path[len(MIGRATIONS):]
        if name == ".gitkeep":
            continue
        match = VERSION.fullmatch(name)
        if status != "A":
            errors.append(f"{path}: 이미 합쳐진 마이그레이션은 고치거나 지우지 않습니다. 새 파일을 더해 주세요.")
        elif not match:
            errors.append(f"{path}: 파일 이름은 V번호__설명.sql 모양이어야 합니다.")
        elif int(match[1]) <= last or int(match[1]) in added:
            errors.append(f"{path}: 번호가 겹치거나 이미 합쳐진 것보다 낮습니다. 마지막 번호 다음을 써 주세요.")
        else:
            added.append(int(match[1]))
    return errors


def main():
    env = os.environ
    base, head = env["BASE_SHA"], env["HEAD_SHA"]
    errors = (check_text(env["BASE_REF"], env["HEAD_REF"], env["TITLE"], env.get("BODY", ""))
              + check_secrets(base, head) + check_migrations(base, head))
    for error in errors:
        print(f"::error::{error}")
    if not errors:
        print("PR 규칙 검사 통과")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
