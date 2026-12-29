#!/usr/bin/env python3
"""Validate canonical Magic Resume JSON without third-party dependencies."""

import argparse
import json
import re
import sys
from datetime import datetime
from pathlib import Path

TEMPLATES = {
    "classic", "modern", "left-right", "timeline", "minimalist",
    "elegant", "creative", "editorial", "swiss", "purple-line",
}
BASIC_KEYS = {
    "name", "title", "employementStatus", "birthDate", "email", "phone", "location",
}
BUILT_IN_SECTIONS = {
    "basic", "skills", "experience", "projects", "education",
    "selfEvaluation", "publications", "certificates",
}
DATE_FORMATS = {"YYYY/MM", "YYYY.MM", "YYYY-MM", "MM/YYYY", "short-month"}
PUBLICATION_LAYOUTS = {"stacked", "compact"}
RICH_TEXT_FIELDS = ("details", "description")


def no_duplicate_keys(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f'duplicate object key "{key}"')
        result[key] = value
    return result


def is_string(value):
    return isinstance(value, str)


def require_dict(value, path, errors):
    if not isinstance(value, dict):
        errors.append(f"{path}: expected object")
        return False
    return True


def require_list(value, path, errors):
    if not isinstance(value, list):
        errors.append(f"{path}: expected array")
        return False
    return True


def require_fields(value, fields, path, errors):
    if not require_dict(value, path, errors):
        return
    for field, kind in fields.items():
        if field not in value:
            errors.append(f"{path}.{field}: missing")
        elif kind == "string" and not is_string(value[field]):
            errors.append(f"{path}.{field}: expected string")
        elif kind == "boolean" and not isinstance(value[field], bool):
            errors.append(f"{path}.{field}: expected boolean")
        elif kind == "number" and (
            not isinstance(value[field], (int, float)) or isinstance(value[field], bool)
        ):
            errors.append(f"{path}.{field}: expected number")
        elif kind == "object" and not isinstance(value[field], dict):
            errors.append(f"{path}.{field}: expected object")
        elif kind == "array" and not isinstance(value[field], list):
            errors.append(f"{path}.{field}: expected array")


def check_unique_ids(items, path, errors):
    ids = [item.get("id") for item in items if isinstance(item, dict) and is_string(item.get("id"))]
    if len(ids) != len(set(ids)):
        errors.append(f"{path}: IDs must be unique within this collection")


def check_iso(value, path, errors):
    if not is_string(value):
        errors.append(f"{path}: expected ISO timestamp string")
        return
    try:
        datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        errors.append(f"{path}: invalid ISO timestamp")


def check_rich_text(value, path, errors):
    if not is_string(value):
        return
    if re.search(r"<\s*/?\s*(script|style|iframe|object|embed)\b", value, re.I):
        errors.append(f"{path}: unsafe or unsupported HTML element")
    if re.search(r"\son[a-z]+\s*=|javascript\s*:", value, re.I):
        errors.append(f"{path}: event handlers and javascript: URLs are forbidden")


def validate_resume(data):
    errors = []
    if not require_dict(data, "$", errors):
        return errors

    require_fields(data, {
        "id": "string", "title": "string", "basic": "object",
        "education": "array", "experience": "array", "projects": "array",
        "certificates": "array",
        "skillContent": "string", "selfEvaluationContent": "string",
        "activeSection": "string", "menuSections": "array",
        "customData": "object", "globalSettings": "object",
    }, "$", errors)
    if "publications" in data and not isinstance(data["publications"], list):
        errors.append("$.publications: expected array")
    if not data.get("id"):
        errors.append("$.id: must not be empty")
    check_iso(data.get("createdAt"), "$.createdAt", errors)
    check_iso(data.get("updatedAt"), "$.updatedAt", errors)
    if not is_string(data.get("templateId")) or data.get("templateId") not in TEMPLATES:
        errors.append(f"$.templateId: expected one of {sorted(TEMPLATES)}")
    if "draggingProjectId" in data and data["draggingProjectId"] is not None and not is_string(data["draggingProjectId"]):
        errors.append("$.draggingProjectId: expected string or null")

    basic = data.get("basic")
    if isinstance(basic, dict):
        require_fields(basic, {
            "name": "string", "title": "string", "employementStatus": "string",
            "email": "string", "phone": "string", "location": "string",
            "birthDate": "string", "icons": "object", "photo": "string",
            "photoConfig": "object", "fieldOrder": "array", "customFields": "array",
            "githubKey": "string", "githubUseName": "string",
            "githubContributionsVisible": "boolean",
        }, "$.basic", errors)
        if "layout" in basic and (not is_string(basic["layout"]) or basic["layout"] not in {"left", "center", "right"}):
            errors.append("$.basic.layout: expected left, center, or right")
        photo = basic.get("photoConfig")
        if isinstance(photo, dict):
            require_fields(photo, {
                "width": "number", "height": "number", "aspectRatio": "string",
                "borderRadius": "string", "customBorderRadius": "number",
            }, "$.basic.photoConfig", errors)
            if not is_string(photo.get("aspectRatio")) or photo.get("aspectRatio") not in {"1:1", "4:3", "3:4", "16:9", "custom"}:
                errors.append("$.basic.photoConfig.aspectRatio: invalid value")
            if not is_string(photo.get("borderRadius")) or photo.get("borderRadius") not in {"none", "medium", "full", "custom"}:
                errors.append("$.basic.photoConfig.borderRadius: invalid value")
        field_order = basic.get("fieldOrder")
        if isinstance(field_order, list):
            for index, field in enumerate(field_order):
                path = f"$.basic.fieldOrder[{index}]"
                require_fields(field, {"id": "string", "key": "string", "label": "string", "visible": "boolean"}, path, errors)
                if isinstance(field, dict) and (not is_string(field.get("key")) or field.get("key") not in BASIC_KEYS):
                    errors.append(f"{path}.key: unknown basic field")
            check_unique_ids(field_order, "$.basic.fieldOrder", errors)
        custom_fields = basic.get("customFields")
        if isinstance(custom_fields, list):
            for index, field in enumerate(custom_fields):
                require_fields(field, {"id": "string", "label": "string", "value": "string"}, f"$.basic.customFields[{index}]", errors)
            check_unique_ids(custom_fields, "$.basic.customFields", errors)

    collection_fields = {
        "education": {"id": "string", "school": "string", "major": "string", "degree": "string", "startDate": "string", "endDate": "string"},
        "experience": {"id": "string", "company": "string", "position": "string", "date": "string", "details": "string"},
        "projects": {"id": "string", "name": "string", "role": "string", "date": "string", "description": "string"},
        "publications": {"id": "string", "title": "string", "authors": "string", "highlightedAuthor": "string", "venue": "string", "date": "string", "status": "string", "link": "string", "description": "string"},
        "certificates": {"id": "string", "url": "string", "width": "number"},
    }
    for collection, fields in collection_fields.items():
        items = data.get(collection)
        if not isinstance(items, list):
            continue
        for index, item in enumerate(items):
            path = f"$.{collection}[{index}]"
            require_fields(item, fields, path, errors)
            if isinstance(item, dict):
                if collection != "certificates" and not isinstance(item.get("visible"), bool):
                    if collection != "publications" or "visible" in item:
                        errors.append(f"{path}.visible: expected boolean")
                if collection == "publications" and (not is_string(item.get("status")) or item.get("status") not in {"", "published", "accepted", "preprint", "submitted"}):
                    errors.append(f"{path}.status: invalid value")
                if collection == "publications" and is_string(item.get("description")) and re.search(r"<\s*/?\s*(p|ul|ol|li|div|span|br|strong|em|script|style|iframe)\b", item["description"], re.I):
                    errors.append(f"{path}.description: publications description is plain text, not HTML")
                elif collection != "publications":
                    for field in RICH_TEXT_FIELDS:
                        if field in item:
                            check_rich_text(item[field], f"{path}.{field}", errors)
        check_unique_ids(items, f"$.{collection}", errors)

    sections = data.get("menuSections")
    section_ids = []
    if isinstance(sections, list):
        for index, section in enumerate(sections):
            path = f"$.menuSections[{index}]"
            require_fields(section, {"id": "string", "title": "string", "icon": "string", "enabled": "boolean", "order": "number"}, path, errors)
            if isinstance(section, dict) and isinstance(section.get("order"), int) is False:
                errors.append(f"{path}.order: expected integer")
        section_ids = [s.get("id") for s in sections if isinstance(s, dict)]
        check_unique_ids(sections, "$.menuSections", errors)
        if "basic" not in section_ids:
            errors.append("$.menuSections: missing basic section")
    if data.get("activeSection") not in section_ids:
        errors.append("$.activeSection: must reference an existing menuSections ID")

    custom_data = data.get("customData")
    if isinstance(custom_data, dict):
        for section_id, items in custom_data.items():
            if section_id in BUILT_IN_SECTIONS or section_id not in section_ids:
                errors.append(f"$.customData.{section_id}: must match a custom menuSections ID")
            if not require_list(items, f"$.customData.{section_id}", errors):
                continue
            for index, item in enumerate(items):
                path = f"$.customData.{section_id}[{index}]"
                require_fields(item, {"id": "string", "title": "string", "subtitle": "string", "dateRange": "string", "description": "string", "visible": "boolean"}, path, errors)
                if isinstance(item, dict):
                    check_rich_text(item.get("description", ""), f"{path}.description", errors)
            check_unique_ids(items, f"$.customData.{section_id}", errors)
        for section_id in section_ids:
            if section_id not in BUILT_IN_SECTIONS and section_id not in custom_data:
                errors.append(f"$.customData.{section_id}: missing data for custom section")

    for field in ("skillContent", "selfEvaluationContent"):
        check_rich_text(data.get(field, ""), f"$.{field}", errors)

    global_settings = data.get("globalSettings")
    if isinstance(global_settings, dict):
        if "dateFormat" in global_settings and global_settings["dateFormat"] is not None:
            if not is_string(global_settings["dateFormat"]) or global_settings["dateFormat"] not in DATE_FORMATS:
                errors.append(f"$.globalSettings.dateFormat: expected one of {sorted(DATE_FORMATS)}")
        if "publicationLayout" in global_settings and global_settings["publicationLayout"] is not None:
            if not is_string(global_settings["publicationLayout"]) or global_settings["publicationLayout"] not in PUBLICATION_LAYOUTS:
                errors.append(f"$.globalSettings.publicationLayout: expected one of {sorted(PUBLICATION_LAYOUTS)}")
        if "publicationGroupByStatus" in global_settings and global_settings["publicationGroupByStatus"] is not None:
            if not isinstance(global_settings["publicationGroupByStatus"], bool):
                errors.append("$.globalSettings.publicationGroupByStatus: expected boolean")

    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", nargs="+", type=Path, help="Magic Resume JSON file(s)")
    args = parser.parse_args()
    failed = False
    for path in args.files:
        try:
            data = json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=no_duplicate_keys)
            errors = validate_resume(data)
        except (OSError, UnicodeError, json.JSONDecodeError, ValueError) as error:
            errors = [str(error)]
        if errors:
            failed = True
            print(f"FAIL {path}", file=sys.stderr)
            for error in errors:
                print(f"  - {error}", file=sys.stderr)
        else:
            print(f"OK {path}")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
