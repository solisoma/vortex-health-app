from pydantic import BaseModel

def get_json_schema_for_model(model: BaseModel, strict: bool = True) -> dict:
    json_schema = model.model_json_schema()
    return {
        "type": "json_schema",
        "json_schema": {
            "name": json_schema["title"],
            "strict": strict,
            "schema": json_schema
        }
    }
