from pydantic import BaseModel, Field


class DownloadResponseSchema(BaseModel):
    download_url: str = Field(
        ...
    )