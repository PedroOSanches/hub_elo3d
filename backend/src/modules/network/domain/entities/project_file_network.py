from pydantic import BaseModel, ConfigDict, Field

class ProjectFileNetwork(BaseModel):
    title: str = Field(
        ...,
        min_length = 1,
        description = "Título do arquivo do projeto"
    )

    object_key: str = Field(
        description = "Chave do arquivo guardado na S3",
        min_length=5,
    )

    size: int = Field(
        gt=0
    )

    content_type: str = Field(
        description="Tipo MIME do arquivo",
        examples=['model/stl', "model/obj", "model/3mf"]
    )

    model_config = ConfigDict(
        extra = "forbid",
        use_enum_values=True
    )