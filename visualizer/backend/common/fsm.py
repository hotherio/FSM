from pydantic import BaseModel, Field, create_model, ConfigDict
from typing import Union, Literal, Any
from collections import defaultdict
from inspect import signature, Signature

from common.tools import BaseFunction

class FunctionOutputRef(BaseModel):
    function_id: int = Field(description="ID of the function for which we reference the output")
    json_path: str | None = Field(description="JSON path request to access the value from the function's output")


TOOL_NAME_FIELD = 'tool_name'

def to_function_signature_model(function_cls: type[BaseFunction], json_schema_extra: dict[str, Any] | None = None) -> tuple[type[BaseModel], type[BaseModel]]:
    """Generates a Pydantic model for the function's arguments and returns its output type."""
    # Ensure __call__ exists for signature inspection
    if not hasattr(function_cls, '__call__') or not callable(function_cls.__call__):
        raise TypeError(f"{function_cls.__name__} must have a callable __call__ method")

    instance = function_cls() # Instantiate to access instance properties like name, description
    call_method = instance.__call__
    S = signature(call_method, follow_wrapped=True)

    params = [p.replace() for n, p in S.parameters.items() if n != 'self']
    new_s = Signature(parameters=params, return_annotation=S.return_annotation)

    output_model = S.return_annotation
    # Basic check if return annotation is a Pydantic model
    if not (isinstance(output_model, type) and issubclass(output_model, BaseModel)):
        # Allow simple types or wrap them if needed for schema generation
        # print(f"Warning: Return annotation for {instance.name} is not a Pydantic model: {output_model}. Using Any.")
        # output_model = Any # Or create a wrapper model if specific schema needed
        # For schema generation, we often need a BaseModel
        output_model = create_model(f"{instance.name}Output", result=(output_model, ...))


    pydantic_fields = {k: defaultdict(dict) for k in new_s.parameters.keys()}
    for param_name, param in new_s.parameters.items():
        if desc := instance.properties.get(param_name):
            pydantic_fields[param_name]['description'] = desc
        if param.default != Signature.empty:
            pydantic_fields[param_name]['default'] = param.default
        # Ensure annotation exists
        if param.annotation == Signature.empty:
            raise TypeError(f"Parameter '{param_name}' in {instance.name}.__call__ must have a type annotation.")


    fields = {k: v for k, v in new_s.parameters.items()}
    model_fields = {
        param_name: (
            Union[param.annotation, FunctionOutputRef], # Allow refs
            Field(**pydantic_fields[param_name])
        )
        for param_name, param in fields.items()
    }

    # Add the tool_name literal field
    model_fields[TOOL_NAME_FIELD] = (
        Literal[instance.name],
        Field(default=instance.name, description="Name of the tool to call"),
    )

    json_schema_extra_final = json_schema_extra or {}
    json_schema_extra_final["description"] = instance.description.strip()

    # Use type() to dynamically create the class based on the instance's name
    args_model: type[BaseModel] = create_model(
        f"{instance.name}Args", # Use a distinct name for the args model
        __config__=ConfigDict(json_schema_extra=json_schema_extra_final),
        **model_fields,
    )

    return args_model, output_model



# Generate the argument models and collect output schemas
def generate_tool_schemas(available_tool_classes):
    FSMs_Args = []
    FSMs_Outputs_Schemas = {}
    for tool_cls in available_tool_classes:
        try:
            args_model, output_model = to_function_signature_model(function_cls=tool_cls)
            FSMs_Args.append(args_model)
            # Store the JSON schema of the *output* model
            FSMs_Outputs_Schemas[tool_cls.name] = output_model.model_json_schema()
        except Exception as e:
            print(f"Error processing tool {tool_cls.__name__}: {e}")
            # Decide how to handle errors: skip tool, raise exception, etc.
            # raise # Uncomment to stop server start on error

    # --- Define the final Function and Functions models for the LLM ---
    class Function(BaseModel):
        function_id: int = Field(description="ID of the function call. Unique for each call.")
        # Union[*] needs the actual types, not instances
        args: Union[tuple(FSMs_Args)] # Use tuple() to expand the list into Union arguments
        parents_ids: list[int] = Field(default=[], description="IDs of functions needed before this one")
        children_ids: list[int] = Field(default=[], description="IDs of functions called after this one")

    class Functions(BaseModel):
        functions: list[Function] = []
        task_done: bool = Field(default=False, description="Will the task be done by calling these functions?")
        task_done_justification: str = Field(description="Justify the task_done status.")

    return Functions, FSMs_Outputs_Schemas, FSMs_Args