"""Zero-database Django REST views sharing TypeFoundryProjects/ local storage."""
import base64
import json
import os
import re
import shutil
from datetime import datetime, timezone
from pathlib import Path

from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods

from studio.font_engine import compile_project_style

SAFE_ID_RE = re.compile(r"^[a-zA-Z0-9_-]{1,80}$")
SAFE_BACKUP_RE = re.compile(r"^backup-[a-zA-Z0-9_.-]{1,80}\.json$")


def _resolve_project_dir(project_id: str) -> Path:
    if not SAFE_ID_RE.match(project_id):
        raise ValueError("Invalid project identifier.")
    root = Path(settings.PROJECTS_ROOT).resolve()
    target = (root / project_id).resolve()
    if not str(target).startswith(str(root) + os.sep):
        raise ValueError("Project path escapes workspace root.")
    return target


def _write_json_atomic(path: Path, payload: dict) -> None:
    tmp = path.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    os.replace(tmp, path)


@require_http_methods(["GET", "POST"])
def projects_collection(request):
    root = Path(settings.PROJECTS_ROOT)
    root.mkdir(parents=True, exist_ok=True)
    if request.method == "GET":
        summaries = []
        for entry in root.iterdir():
            if not entry.is_dir() or not SAFE_ID_RE.match(entry.name):
                continue
            pfile = entry / "project.json"
            if not pfile.exists():
                continue
            proj = json.loads(pfile.read_text(encoding="utf-8"))
            styles = proj.get("styles", [])
            active = next((s for s in styles if s.get("id") == proj.get("activeStyleId")), styles[0] if styles else {})
            summaries.append(
                {
                    "id": proj["id"],
                    "name": proj.get("name", "Untitled"),
                    "slug": proj.get("slug", proj["id"]),
                    "designer": proj.get("designer", ""),
                    "foundry": proj.get("foundry", ""),
                    "version": proj.get("version", "1.000"),
                    "classification": proj.get("classification", "Sans-Serif"),
                    "updatedAt": proj.get("updatedAt", ""),
                    "styleCount": len(styles),
                    "glyphCount": len(active.get("glyphs", {})),
                    "kerningCount": len(active.get("kerning", [])),
                    "previewChars": ["A", "g", "R", "a", "e", "o", "S", "2", "&"],
                    "sampleGlyphs": {},
                    "metrics": proj.get("metrics", {}),
                }
            )
        return JsonResponse({"storageRoot": "TypeFoundryProjects/", "projects": summaries})

    try:
        body = json.loads(request.body.decode("utf-8"))
        proj = body.get("project") or body
        proj_id = proj.get("id") or f"project-{int(datetime.now(timezone.utc).timestamp())}"
        pdir = _resolve_project_dir(proj_id)
        pdir.mkdir(parents=True, exist_ok=True)
        (pdir / "glyphs").mkdir(exist_ok=True)
        (pdir / "exports").mkdir(exist_ok=True)
        (pdir / "backups").mkdir(exist_ok=True)
        proj["id"] = proj_id
        _write_json_atomic(pdir / "project.json", proj)
        return JsonResponse(proj, status=201)
    except Exception as exc:
        return JsonResponse({"error": str(exc)}, status=400)


@require_http_methods(["GET", "PUT", "DELETE"])
def project_detail(request, project_id: str):
    try:
        pdir = _resolve_project_dir(project_id)
    except ValueError as exc:
        return JsonResponse({"error": str(exc)}, status=400)

    pfile = pdir / "project.json"
    if request.method == "GET":
        if not pfile.exists():
            return JsonResponse({"error": "Project not found."}, status=404)
        return JsonResponse(json.loads(pfile.read_text(encoding="utf-8")))

    if request.method == "PUT":
        try:
            payload = json.loads(request.body.decode("utf-8"))
            pdir.mkdir(parents=True, exist_ok=True)
            bdir = pdir / "backups"
            bdir.mkdir(exist_ok=True)
            if pfile.exists():
                stamp = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H-%M-%S")
                shutil.copy2(pfile, bdir / f"backup-{stamp}.json")
            payload["id"] = project_id
            payload["updatedAt"] = datetime.now(timezone.utc).isoformat()
            _write_json_atomic(pfile, payload)
            return JsonResponse(payload)
        except Exception as exc:
            return JsonResponse({"error": str(exc)}, status=400)

    if not pdir.exists():
        return JsonResponse({"error": "Project not found."}, status=404)
    shutil.rmtree(pdir)
    return JsonResponse({"deleted": True, "id": project_id})


