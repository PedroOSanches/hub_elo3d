from pydantic import BaseModel


class DownloadUrlRequestSchema(BaseModel):
    object_key: str
    file_name: str