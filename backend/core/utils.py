from pydantic import BaseModel


def _inline_refs(schema: dict, defs: dict, _resolving: frozenset = frozenset()) -> dict:
    """
    Recursively walk a JSON Schema dict and replace every
    {'$ref': '#/$defs/Foo'} with the actual definition,
    so the schema sent to the API has no unresolved references.
    Tracks refs currently being resolved to break circular references
    (e.g. self-referential models like Branch).
    """
    if "$ref" in schema:
        ref_name = schema["$ref"].split("/")[-1]
        if ref_name in _resolving:
            # Circular reference — return a plain object placeholder to break the cycle
            return {"type": "object", "title": ref_name}
        resolved = defs.get(ref_name, {})
        return _inline_refs(resolved, defs, _resolving | {ref_name})

    result = {}
    for key, value in schema.items():
        if key == "$defs":
            # Drop the $defs block — they'll be inlined where used
            continue
        elif isinstance(value, dict):
            result[key] = _inline_refs(value, defs, _resolving)
        elif isinstance(value, list):
            result[key] = [
                _inline_refs(item, defs, _resolving) if isinstance(item, dict) else item
                for item in value
            ]
        else:
            result[key] = value
    return result


def get_json_schema_for_model(model: BaseModel, strict: bool = True) -> dict:
    json_schema = model.model_json_schema()
    defs = json_schema.get("$defs", {})
    inlined_schema = _inline_refs(json_schema, defs)
    return {
        "type": "json_schema",
        "json_schema": {
            "name": inlined_schema["title"],
            "strict": strict,
            "schema": inlined_schema,
        },
    }
