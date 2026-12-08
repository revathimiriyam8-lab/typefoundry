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


@require_http_methods(["GET"])
def project_backups(request, project_id: str):
    try:
        bdir = _resolve_project_dir(project_id) / "backups"
        if not bdir.exists():
            return JsonResponse({"backups": []})
        items = []
        for f in sorted(bdir.iterdir(), reverse=True):
            if f.is_file() and SAFE_BACKUP_RE.match(f.name):
                st = f.stat()
                items.append(
                    {
                        "filename": f.name,
                        "timestamp": datetime.fromtimestamp(st.st_mtime, timezone.utc).isoformat(),
                        "sizeBytes": st.st_size,
                    }
                )
        return JsonResponse({"backups": items})
    except Exception as exc:
        return JsonResponse({"error": str(exc)}, status=400)


@require_http_methods(["POST"])
def restore_backup(request, project_id: str, filename: str):
    if not SAFE_BACKUP_RE.match(filename):
        return JsonResponse({"error": "Invalid backup filename."}, status=400)
    try:
        pdir = _resolve_project_dir(project_id)
        bfile = (pdir / "backups" / filename).resolve()
        if not str(bfile).startswith(str((pdir / "backups").resolve()) + os.sep) or not bfile.exists():
            return JsonResponse({"error": "Backup not found."}, status=404)
        restored = json.loads(bfile.read_text(encoding="utf-8"))
        restored["id"] = project_id
        _write_json_atomic(pdir / "project.json", restored)
        return JsonResponse(restored)
    except Exception as exc:
        return JsonResponse({"error": str(exc)}, status=400)


@require_http_methods(["POST"])
def export_font(request, project_id: str):
    try:
        body = json.loads(request.body.decode("utf-8"))
        fmt = body.get("format", "otf")
        pdir = _resolve_project_dir(project_id)
        project = body.get("project") or json.loads((pdir / "project.json").read_text(encoding="utf-8"))
        styles = project.get("styles", [])
        style = next((s for s in styles if s.get("id") == body.get("styleId")), styles[0])
        binary = compile_project_style(project, style, fmt=fmt if fmt in ("otf", "ttf", "woff") else "otf")
        exports_dir = pdir / "exports"
        exports_dir.mkdir(exist_ok=True)
        fname = f"{project.get('slug', project_id)}-{style.get('name', 'regular').lower()}.{fmt}"
        (exports_dir / fname).write_bytes(binary)
        return JsonResponse(
            {
                "filename": fname,
                "mimeType": f"font/{fmt}",
                "savedPath": f"TypeFoundryProjects/{project_id}/exports/{fname}",
                "byteLength": len(binary),
                "base64": base64.b64encode(binary).decode("ascii"),
            }
        )
    except Exception as exc:
        return JsonResponse({"error": str(exc)}, status=500)


@require_http_methods(["POST"])
def import_font(request):
    return JsonResponse({"error": "Use FontTools TTFont import via TypeFoundry CLI or Studio server."}, status=501)


@require_http_methods(["POST"])
def validate_font(request):
    try:
        body = json.loads(request.body.decode("utf-8"))
        project = body["project"]
        style = project["styles"][0]
        raw = compile_project_style(project, style, fmt="otf")
        return JsonResponse({"valid": True, "compiledBytes": len(raw), "issues": []})
    except Exception as exc:
        return JsonResponse({"valid": False, "error": str(exc)}, status=400)
