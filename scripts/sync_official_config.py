#!/usr/bin/env python3
"""Losslessly sync macOS official Antigravity config into Antigravity Community Preview.

Copies only user workbench extensions & settings from the real macOS user HOME
(~/.gemini/config/ and ~/.gemini/{AGENTS,GEMINI}.md) into the isolated preview HOME
(~/Library/Application Support/Antigravity Community Preview/Home/.gemini/):
  - plugins/<name>/       (full directory copy; never overwrites existing or Studio Kit plugins)
  - skills/<name>/        (full directory copy; skips skills already present or disabled in Preview)
  - global_skills/<name>/ (if present)
  - rules/<file>          (skips files already present or .disabled in Preview)
  - global_workflows/     (if present)
  - mcp_config.json       (additive merge of mcpServers / servers with .bak backup)
  - hooks.json            (additive merge with .bak backup)
  - config.json           (additive merge of plugins enablement map; keeps Studio Kit plugins enabled)
  - projects/*.json       (non-sidecar custom project definitions only)
  - AGENTS.md / GEMINI.md (copied only if missing in Preview)

Strict safety boundaries:
  - Always resolves real macOS user home via pwd.getpwuid() (safe even when run inside Preview's
    overridden $HOME).
  - Never touches /Applications/Antigravity.app.
  - Never copies macOS Keychains, OAuth tokens, Cookies, UserData, or conversation SQLite DBs.
  - Additive & idempotent by default: never overwrites existing Preview configs or deletes files.
"""

import argparse
import json
import os
import pathlib
import re
import shutil
import sys

PROTECTED_PLUGINS = frozenset({"gemini-pulse", "theme-canvas"})
EXCLUDED_COPY_NAMES = frozenset({
    ".DS_Store",
    "Thumbs.db",
    "runtime.json",
    "port.txt",
    ".git",
    "__pycache__",
})


def real_user_home() -> pathlib.Path:
    if os.name == "posix" and os.environ.get("AGY_USE_ENV_HOME") != "1":
        try:
            import pwd
            return pathlib.Path(pwd.getpwuid(os.getuid()).pw_dir)
        except Exception:
            pass
    return pathlib.Path.home()


def default_preview_home(user_home: pathlib.Path = None) -> pathlib.Path:
    base_home = user_home or real_user_home()
    return base_home / "Library" / "Application Support" / "Antigravity Community Preview" / "Home"


def strip_json_comments_and_commas(raw: str) -> str:
    text = raw.lstrip("\ufeff")
    out = []
    i = 0
    n = len(text)
    in_str = False
    while i < n:
        ch = text[i]
        if in_str:
            out.append(ch)
            if ch == "\\" and i + 1 < n:
                out.append(text[i + 1])
                i += 2
                continue
            if ch == '"':
                in_str = False
            i += 1
            continue
        if ch == '"':
            in_str = True
            out.append(ch)
            i += 1
            continue
        if ch == "/" and i + 1 < n and text[i + 1] == "/":
            i += 2
            while i < n and text[i] not in ("\n", "\r"):
                i += 1
            continue
        if ch == "/" and i + 1 < n and text[i + 1] == "*":
            i += 2
            while i + 1 < n and not (text[i] == "*" and text[i + 1] == "/"):
                i += 1
            i += 2
            continue
        out.append(ch)
        i += 1
    cleaned = "".join(out)
    return re.sub(r",(\s*[}\]])", r"\1", cleaned)


def read_json_loose(path: pathlib.Path):
    if not path.is_file():
        return None
    try:
        raw = path.read_text(encoding="utf-8")
        return json.loads(strip_json_comments_and_commas(raw))
    except Exception:
        return None


def write_json_atomic(path: pathlib.Path, data: dict, backup_suffix: str = ".before-official-sync.bak"):
    path.parent.mkdir(parents=True, exist_ok=True)
    backup_path = None
    if path.is_file():
        cand = path.with_name(path.name + backup_suffix)
        if not cand.exists():
            shutil.copy2(path, cand)
            backup_path = str(cand)
    tmp = path.with_name(f"{path.name}.sync-tmp.{os.getpid()}")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(tmp, path)
    return backup_path


def _copy_ignore(_src_dir, names):
    ignored = set()
    for name in names:
        if name in EXCLUDED_COPY_NAMES or name.endswith(".pyc") or name.endswith(".pyo"):
            ignored.add(name)
    return ignored


def _copy_tree_safe(src: pathlib.Path, dst: pathlib.Path):
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copytree(
        src,
        dst,
        symlinks=False,
        ignore=_copy_ignore,
        ignore_dangling_symlinks=True,
    )


def _norm_rule_base(filename: str) -> str:
    if filename.endswith(".disabled"):
        return filename[: -len(".disabled")]
    return filename


def _is_non_sidecar_project_file(path: pathlib.Path) -> bool:
    if not path.is_file() or path.suffix.lower() != ".json":
        return False
    if path.name == "default-cli-project.json":
        return False
    doc = read_json_loose(path)
    if not isinstance(doc, dict):
        return False
    if doc.get("sidecar"):
        return False
    return True


def _merge_hooks_doc(src_doc, dst_doc):
    """Additively merge hooks.json structures (dict of event -> list or dict)."""
    if not isinstance(src_doc, dict):
        return dst_doc if isinstance(dst_doc, dict) else {}, 0
    merged = json.loads(json.dumps(dst_doc)) if isinstance(dst_doc, dict) else {}
    added = 0
    for key, val in src_doc.items():
        if key not in merged:
            merged[key] = json.loads(json.dumps(val))
            added += len(val) if isinstance(val, list) else 1
        elif isinstance(val, list) and isinstance(merged[key], list):
            existing_sigs = {json.dumps(item, sort_keys=True, ensure_ascii=False) for item in merged[key]}
            for item in val:
                sig = json.dumps(item, sort_keys=True, ensure_ascii=False)
                if sig not in existing_sigs:
                    merged[key].append(json.loads(json.dumps(item)))
                    existing_sigs.add(sig)
                    added += 1
        elif isinstance(val, dict) and isinstance(merged[key], dict):
            sub_merged, sub_added = _merge_hooks_doc(val, merged[key])
            merged[key] = sub_merged
            added += sub_added
    return merged, added


def compute_sync_plan(official_home: pathlib.Path, preview_home: pathlib.Path) -> dict:
    off_gemini = official_home / ".gemini"
    pre_gemini = preview_home / ".gemini"
    off_cfg = off_gemini / "config"
    pre_cfg = pre_gemini / "config"

    same_home = False
    try:
        same_home = official_home.resolve() == preview_home.resolve()
    except Exception:
        same_home = str(official_home) == str(preview_home)

    plan = {
        "supported": (not same_home) and off_gemini.is_dir(),
        "same_home": same_home,
        "official_exists": off_gemini.is_dir(),
        "preview_exists": pre_gemini.is_dir(),
        "plugins": [],
        "plugin_enables": [],
        "skills": [],
        "global_skills": [],
        "rules": [],
        "workflows": [],
        "root_rules": [],
        "mcp_servers": [],
        "hooks_added": 0,
        "projects": [],
        "skipped": {
            "plugins": [],
            "skills": [],
            "rules": [],
            "mcp_servers": [],
        },
    }
    if not plan["supported"]:
        return plan

    # 1. Plugins directories
    off_plugins = off_cfg / "plugins"
    pre_plugins = pre_cfg / "plugins"
    if off_plugins.is_dir():
        for entry in sorted(off_plugins.iterdir(), key=lambda p: p.name):
            name = entry.name
            if name.startswith(".") or not entry.is_dir():
                continue
            if name in PROTECTED_PLUGINS:
                plan["skipped"]["plugins"].append(name)
                continue
            if (pre_plugins / name).exists():
                plan["skipped"]["plugins"].append(name)
                continue
            plan["plugins"].append(name)

    # 2. config.json plugin enablement entries
    off_config_doc = read_json_loose(off_cfg / "config.json") or {}
    pre_config_doc = read_json_loose(pre_cfg / "config.json") or {}
    off_plugin_map = off_config_doc.get("plugins") if isinstance(off_config_doc, dict) else {}
    pre_plugin_map = pre_config_doc.get("plugins") if isinstance(pre_config_doc, dict) else {}
    if isinstance(off_plugin_map, dict):
        if not isinstance(pre_plugin_map, dict):
            pre_plugin_map = {}
        for pname in sorted(off_plugin_map.keys()):
            if pname in PROTECTED_PLUGINS:
                continue
            if pname not in pre_plugin_map:
                plan["plugin_enables"].append(pname)

    # 3. Standalone skills (config/skills and config/global_skills)
    for bucket_key, rel_name in (("skills", "skills"), ("global_skills", "global_skills")):
        off_sdir = off_cfg / rel_name
        pre_sdir = pre_cfg / rel_name
        pre_disabled = pre_cfg / (".skills-disabled" if rel_name == "skills" else ".global-skills-disabled")
        if off_sdir.is_dir():
            for entry in sorted(off_sdir.iterdir(), key=lambda p: p.name):
                name = entry.name
                if name.startswith("."):
                    continue
                if not (entry.is_dir() or (entry.is_file() and name.endswith(".md"))):
                    continue
                if (pre_sdir / name).exists() or (pre_disabled / name).exists():
                    if bucket_key == "skills":
                        plan["skipped"]["skills"].append(name)
                    continue
                plan[bucket_key].append(name)

    # 4. Rules & global_workflows
    off_rules = off_cfg / "rules"
    pre_rules = pre_cfg / "rules"
    existing_rule_bases = set()
    if pre_rules.is_dir():
        for entry in pre_rules.iterdir():
            if not entry.name.startswith("."):
                existing_rule_bases.add(_norm_rule_base(entry.name))
    if off_rules.is_dir():
        for entry in sorted(off_rules.iterdir(), key=lambda p: p.name):
            name = entry.name
            if name.startswith(".") or not entry.is_file():
                continue
            base = _norm_rule_base(name)
            if base in existing_rule_bases:
                plan["skipped"]["rules"].append(name)
                continue
            plan["rules"].append(name)

    off_wf = off_cfg / "global_workflows"
    pre_wf = pre_cfg / "global_workflows"
    if off_wf.is_dir():
        for entry in sorted(off_wf.iterdir(), key=lambda p: p.name):
            if entry.name.startswith(".") or not entry.is_file():
                continue
            if not (pre_wf / entry.name).exists():
                plan["workflows"].append(entry.name)

    for root_md in ("AGENTS.md", "GEMINI.md"):
        if (off_gemini / root_md).is_file() and not (pre_gemini / root_md).exists():
            plan["root_rules"].append(root_md)

    # 5. MCP servers (config/mcp_config.json)
    off_mcp_doc = read_json_loose(off_cfg / "mcp_config.json") or {}
    pre_mcp_doc = read_json_loose(pre_cfg / "mcp_config.json") or {}
    off_servers = {}
    if isinstance(off_mcp_doc, dict):
        if isinstance(off_mcp_doc.get("mcpServers"), dict):
            off_servers = off_mcp_doc["mcpServers"]
        elif isinstance(off_mcp_doc.get("servers"), dict):
            off_servers = off_mcp_doc["servers"]
    pre_servers = {}
    if isinstance(pre_mcp_doc, dict):
        if isinstance(pre_mcp_doc.get("mcpServers"), dict):
            pre_servers = pre_mcp_doc["mcpServers"]
        elif isinstance(pre_mcp_doc.get("servers"), dict):
            pre_servers = pre_mcp_doc["servers"]
    for sname in sorted(off_servers.keys()):
        if sname in pre_servers:
            plan["skipped"]["mcp_servers"].append(sname)
        else:
            plan["mcp_servers"].append(sname)

    # 6. hooks.json
    off_hooks = read_json_loose(off_cfg / "hooks.json")
    pre_hooks = read_json_loose(pre_cfg / "hooks.json") or {}
    if isinstance(off_hooks, dict) and off_hooks:
        _, added_hooks = _merge_hooks_doc(off_hooks, pre_hooks)
        plan["hooks_added"] = added_hooks

    # 7. Non-sidecar user project definitions (config/projects/*.json)
    off_proj = off_cfg / "projects"
    pre_proj = pre_cfg / "projects"
    if off_proj.is_dir():
        for entry in sorted(off_proj.iterdir(), key=lambda p: p.name):
            if _is_non_sidecar_project_file(entry) and not (pre_proj / entry.name).exists():
                plan["projects"].append(entry.name)

    plan["total_pending"] = (
        len(plan["plugins"])
        + len(plan["skills"])
        + len(plan["global_skills"])
        + len(plan["rules"])
        + len(plan["workflows"])
        + len(plan["root_rules"])
        + len(plan["mcp_servers"])
        + int(plan["hooks_added"])
        + len(plan["projects"])
    )
    return plan


def sync_official_to_preview(
    official_home: pathlib.Path = None,
    preview_home: pathlib.Path = None,
    dry_run: bool = False,
) -> dict:
    off_home = (official_home or real_user_home()).expanduser()
    pre_home = (preview_home or default_preview_home(off_home)).expanduser()
    plan = compute_sync_plan(off_home, pre_home)

    result = {
        "ok": True,
        "dry_run": bool(dry_run),
        "supported": plan["supported"],
        "total_pending": plan.get("total_pending", 0),
        "synced": {
            "plugins": [],
            "plugin_enables": [],
            "skills": [],
            "global_skills": [],
            "rules": [],
            "workflows": [],
            "root_rules": [],
            "mcp_servers": [],
            "hooks_added": 0,
            "projects": [],
        },
        "skipped": plan["skipped"],
        "backups": [],
        "errors": [],
    }

    if not plan["supported"] or dry_run:
        if dry_run:
            result["planned"] = {
                k: plan[k]
                for k in (
                    "plugins",
                    "plugin_enables",
                    "skills",
                    "global_skills",
                    "rules",
                    "workflows",
                    "root_rules",
                    "mcp_servers",
                    "hooks_added",
                    "projects",
                )
            }
        return result

    off_gemini = off_home / ".gemini"
    pre_gemini = pre_home / ".gemini"
    off_cfg = off_gemini / "config"
    pre_cfg = pre_gemini / "config"
    pre_cfg.mkdir(parents=True, exist_ok=True)

    # 1. Copy plugin directories
    for pname in plan["plugins"]:
        try:
            _copy_tree_safe(off_cfg / "plugins" / pname, pre_cfg / "plugins" / pname)
            result["synced"]["plugins"].append(pname)
        except Exception as exc:
            result["errors"].append(f"plugin:{pname}: {exc}")

    # 2. Merge config.json plugins map (preserving gemini-pulse & theme-canvas enabled)
    if plan["plugin_enables"] or plan["plugins"]:
        try:
            off_config_doc = read_json_loose(off_cfg / "config.json") or {}
            pre_config_path = pre_cfg / "config.json"
            pre_config_doc = read_json_loose(pre_config_path) or {}
            if not isinstance(pre_config_doc, dict):
                pre_config_doc = {}
            pre_plugins_map = pre_config_doc.setdefault("plugins", {})
            if not isinstance(pre_plugins_map, dict):
                pre_plugins_map = {}
                pre_config_doc["plugins"] = pre_plugins_map
            off_plugins_map = off_config_doc.get("plugins") if isinstance(off_config_doc, dict) else {}
            changed_cfg = False
            if isinstance(off_plugins_map, dict):
                for pname in plan["plugin_enables"]:
                    if pname in PROTECTED_PLUGINS or pname in pre_plugins_map:
                        continue
                    val = off_plugins_map.get(pname)
                    pre_plugins_map[pname] = json.loads(json.dumps(val)) if isinstance(val, dict) else {"enabled": True}
                    result["synced"]["plugin_enables"].append(pname)
                    changed_cfg = True
            # Ensure copied plugins with no explicit entry are enabled if not already configured
            for pname in result["synced"]["plugins"]:
                if pname not in pre_plugins_map:
                    pre_plugins_map[pname] = {"enabled": True}
                    result["synced"]["plugin_enables"].append(pname)
                    changed_cfg = True
            # Always protect Studio Kit plugins if present in preview
            for kit_p in PROTECTED_PLUGINS:
                if (pre_cfg / "plugins" / kit_p).is_dir():
                    entry = pre_plugins_map.get(kit_p)
                    if not isinstance(entry, dict) or entry.get("enabled") is not True:
                        pre_plugins_map[kit_p] = {**(entry if isinstance(entry, dict) else {}), "enabled": True}
                        changed_cfg = True
            if changed_cfg:
                bak = write_json_atomic(pre_config_path, pre_config_doc)
                if bak:
                    result["backups"].append(bak)
        except Exception as exc:
            result["errors"].append(f"config.json: {exc}")

    # 3. Copy standalone skills
    for bucket_key, rel_name in (("skills", "skills"), ("global_skills", "global_skills")):
        for sname in plan[bucket_key]:
            src = off_cfg / rel_name / sname
            dst = pre_cfg / rel_name / sname
            try:
                if src.is_dir():
                    _copy_tree_safe(src, dst)
                elif src.is_file():
                    dst.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(src, dst)
                result["synced"][bucket_key].append(sname)
            except Exception as exc:
                result["errors"].append(f"{bucket_key}:{sname}: {exc}")

    # 4. Copy rules, workflows, root rules
    for rname in plan["rules"]:
        try:
            dst = pre_cfg / "rules" / rname
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(off_cfg / "rules" / rname, dst)
            result["synced"]["rules"].append(rname)
        except Exception as exc:
            result["errors"].append(f"rule:{rname}: {exc}")

    for wname in plan["workflows"]:
        try:
            dst = pre_cfg / "global_workflows" / wname
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(off_cfg / "global_workflows" / wname, dst)
            result["synced"]["workflows"].append(wname)
        except Exception as exc:
            result["errors"].append(f"workflow:{wname}: {exc}")

    for root_md in plan["root_rules"]:
        try:
            dst = pre_gemini / root_md
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(off_gemini / root_md, dst)
            result["synced"]["root_rules"].append(root_md)
        except Exception as exc:
            result["errors"].append(f"root_rule:{root_md}: {exc}")

    # 5. Merge mcp_config.json
    if plan["mcp_servers"]:
        try:
            off_mcp_doc = read_json_loose(off_cfg / "mcp_config.json") or {}
            pre_mcp_path = pre_cfg / "mcp_config.json"
            pre_mcp_doc = read_json_loose(pre_mcp_path)
            if not isinstance(pre_mcp_doc, dict):
                pre_mcp_doc = {"mcpServers": {}}
            off_servers = (
                off_mcp_doc.get("mcpServers")
                if isinstance(off_mcp_doc.get("mcpServers"), dict)
                else (off_mcp_doc.get("servers") if isinstance(off_mcp_doc.get("servers"), dict) else {})
            )
            map_key = "mcpServers"
            if "mcpServers" not in pre_mcp_doc and isinstance(pre_mcp_doc.get("servers"), dict):
                map_key = "servers"
            if not isinstance(pre_mcp_doc.get(map_key), dict):
                pre_mcp_doc[map_key] = {}
            pre_servers = pre_mcp_doc[map_key]
            for sname in plan["mcp_servers"]:
                if sname not in pre_servers and sname in off_servers:
                    pre_servers[sname] = json.loads(json.dumps(off_servers[sname]))
                    result["synced"]["mcp_servers"].append(sname)
            if result["synced"]["mcp_servers"]:
                bak = write_json_atomic(pre_mcp_path, pre_mcp_doc)
                if bak:
                    result["backups"].append(bak)
        except Exception as exc:
            result["errors"].append(f"mcp_config.json: {exc}")

    # 6. Merge hooks.json
    if plan["hooks_added"] > 0:
        try:
            off_hooks = read_json_loose(off_cfg / "hooks.json") or {}
            pre_hooks_path = pre_cfg / "hooks.json"
            pre_hooks = read_json_loose(pre_hooks_path) or {}
            merged_hooks, added = _merge_hooks_doc(off_hooks, pre_hooks)
            if added > 0:
                bak = write_json_atomic(pre_hooks_path, merged_hooks)
                if bak:
                    result["backups"].append(bak)
                result["synced"]["hooks_added"] = added
        except Exception as exc:
            result["errors"].append(f"hooks.json: {exc}")

    # 7. Copy non-sidecar project definitions
    for pname in plan["projects"]:
        try:
            dst = pre_cfg / "projects" / pname
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(off_cfg / "projects" / pname, dst)
            result["synced"]["projects"].append(pname)
        except Exception as exc:
            result["errors"].append(f"project:{pname}: {exc}")

    result["total_synced"] = (
        len(result["synced"]["plugins"])
        + len(result["synced"]["skills"])
        + len(result["synced"]["global_skills"])
        + len(result["synced"]["rules"])
        + len(result["synced"]["workflows"])
        + len(result["synced"]["root_rules"])
        + len(result["synced"]["mcp_servers"])
        + int(result["synced"]["hooks_added"])
        + len(result["synced"]["projects"])
    )
    if result["errors"]:
        result["ok"] = False
    return result


def format_human_report(res: dict) -> str:
    if not res.get("supported"):
        return "[info] No separate macOS official ~/.gemini directory found to sync."
    if res.get("dry_run"):
        p = res.get("planned", {})
        total = res.get("total_pending", 0)
        if total == 0:
            return "[ok] Preview config is already in sync with official ~/.gemini/config (0 pending items)."
        lines = [f"[dry-run] Would losslessly sync {total} item(s) from official ~/.gemini/config into Preview:"]
        if p.get("plugins"):
            lines.append(f"  - plugins ({len(p['plugins'])}): {', '.join(p['plugins'])}")
        if p.get("skills"):
            lines.append(f"  - skills ({len(p['skills'])}): {', '.join(p['skills'][:12])}" + (" ..." if len(p["skills"]) > 12 else ""))
        if p.get("global_skills"):
            lines.append(f"  - global_skills ({len(p['global_skills'])}): {', '.join(p['global_skills'][:12])}")
        if p.get("rules"):
            lines.append(f"  - rules ({len(p['rules'])}): {', '.join(p['rules'])}")
        if p.get("root_rules"):
            lines.append(f"  - root rules: {', '.join(p['root_rules'])}")
        if p.get("workflows"):
            lines.append(f"  - global_workflows ({len(p['workflows'])}): {', '.join(p['workflows'])}")
        if p.get("mcp_servers"):
            lines.append(f"  - MCP servers ({len(p['mcp_servers'])}): {', '.join(p['mcp_servers'])}")
        if p.get("hooks_added"):
            lines.append(f"  - hooks entries: {p['hooks_added']}")
        if p.get("projects"):
            lines.append(f"  - custom projects ({len(p['projects'])}): {', '.join(p['projects'])}")
        lines.append("  (Keychains, OAuth tokens, Cookies, and conversation DBs are NEVER copied.)")
        return "\n".join(lines)

    s = res.get("synced", {})
    total = res.get("total_synced", 0)
    if total == 0 and not res.get("errors"):
        return "[ok] Preview config is already up to date with official ~/.gemini/config (0 new items copied)."

    lines = [f"[ok] Losslessly synced {total} item(s) from official Antigravity into Preview:"]
    if s.get("plugins"):
        lines.append(f"  - plugins ({len(s['plugins'])}): {', '.join(s['plugins'])}")
    if s.get("skills"):
        lines.append(f"  - skills ({len(s['skills'])}): {', '.join(s['skills'][:12])}" + (" ..." if len(s["skills"]) > 12 else ""))
    if s.get("global_skills"):
        lines.append(f"  - global_skills ({len(s['global_skills'])}): {', '.join(s['global_skills'][:12])}")
    if s.get("rules"):
        lines.append(f"  - rules ({len(s['rules'])}): {', '.join(s['rules'])}")
    if s.get("root_rules"):
        lines.append(f"  - root rules: {', '.join(s['root_rules'])}")
    if s.get("workflows"):
        lines.append(f"  - global_workflows ({len(s['workflows'])}): {', '.join(s['workflows'])}")
    if s.get("mcp_servers"):
        lines.append(f"  - MCP servers ({len(s['mcp_servers'])}): {', '.join(s['mcp_servers'])}")
    if s.get("hooks_added"):
        lines.append(f"  - hooks entries: {s['hooks_added']}")
    if s.get("projects"):
        lines.append(f"  - custom projects ({len(s['projects'])}): {', '.join(s['projects'])}")
    if res.get("errors"):
        lines.append(f"[warn] {len(res['errors'])} item(s) had errors:")
        for err in res["errors"]:
            lines.append(f"  ! {err}")
    lines.append("  Restart Antigravity Community Preview (Cmd+Q then reopen) so newly synced plugins take effect.")
    return "\n".join(lines)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--official-home", help="Override real user HOME (default: pwd.getpwuid)")
    ap.add_argument("--preview-home", help="Override Preview isolated HOME")
    ap.add_argument("--dry-run", action="store_true", help="Preview what would be synced without modifying files")
    ap.add_argument("--json", action="store_true", dest="as_json", help="Print machine-readable JSON output")
    args = ap.parse_args()

    if sys.platform != "darwin" and not (args.official_home and args.preview_home):
        msg = "macOS isolated preview sync is only applicable on macOS (Windows patches official Antigravity in place)."
        if args.as_json:
            print(json.dumps({"ok": True, "supported": False, "message": msg}, ensure_ascii=False))
        else:
            print(f"[info] {msg}")
        return 0

    off_home = pathlib.Path(args.official_home).expanduser() if args.official_home else None
    pre_home = pathlib.Path(args.preview_home).expanduser() if args.preview_home else None
    res = sync_official_to_preview(off_home, pre_home, dry_run=args.dry_run)
    if args.as_json:
        print(json.dumps(res, ensure_ascii=False, indent=2))
    else:
        print(format_human_report(res))
    return 0 if res.get("ok") else 1


if __name__ == "__main__":
    sys.exit(main())
