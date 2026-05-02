import json
import inspect
from pydantic import BaseModel
from typing import get_type_hints, Callable, Any

def serialize_data(message_type: str, content: Any, is_dict: bool = False) -> str:
    """
    Formats data for Server-Sent Events (SSE) streaming.
    - message_type: e.g. "thought", "action", "result"
    - content: The actual data (string or dict)
    """
    if is_dict:
        if not isinstance(content, dict):
            # If it's a Pydantic model, convert to dict
            if hasattr(content, "model_dump"):
                content = content.model_dump()
            else:
                raise ValueError("content must be a dict or Pydantic model when is_dict=True")
    
    return f"data: {json.dumps({'type': message_type, 'content': content})}\n\n"


def tool_definition(desc: str) -> Callable:
    """
    Decorator to create an OpenAI-compatible tool specification from a function.
    Automatically parses type hints and docstring parameter descriptions.
    """
    def decorator(func: Callable):
        sig = inspect.signature(func)
        type_hints = get_type_hints(func)
        
        properties = {}
        required = []
        
        # Mapping Python types to JSON Schema types
        type_mapping = {
            str: "string",
            int: "integer",
            float: "number",
            bool: "boolean",
            list: "array",
            dict: "object"
        }
        
        for param_name, param in sig.parameters.items():
            if param_name == 'self':
                continue
                
            # Get type from hint, default to string
            p_type = type_hints.get(param_name, str)
            json_type = type_mapping.get(p_type, "string")
            
            # Extract description from docstring if it follows "param_name: description" format
            p_desc = f"The {param_name} parameter"
            doc = func.__doc__ or ""
            for line in doc.split('\n'):
                if f"{param_name}:" in line:
                    p_desc = line.split(f"{param_name}:")[1].strip()
            
            properties[param_name] = {
                "type": json_type,
                "description": p_desc
            }
            
            if param.default == inspect.Parameter.empty:
                required.append(param_name)
        
        # Attach the tool spec to the function for easy retrieval
        func.tool_spec = {
            "type": "function",
            "function": {
                "name": func.__name__,
                "description": desc,
                "parameters": {
                    "type": "object",
                    "properties": properties,
                    "required": required,
                },
            }
        }
        return func
    return decorator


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
