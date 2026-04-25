from pydantic import BaseModel

def get_json_schema_for_model(model: BaseModel) -> dict:
    json_schema = model.model_json_schema()
    return {
        "type": "json_schema",
        "json_schema": {
            "name": json_schema["title"],
            "strict": True,
            "schema": json_schema
        }
    }