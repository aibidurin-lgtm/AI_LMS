import uuid
from datetime import datetime

from pydantic import BaseModel


class DomainCreate(BaseModel):
    name: str
    description: str = ""


class DomainResponse(BaseModel):
    id: uuid.UUID
    name: str
    description: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class DomainWithModules(DomainResponse):
    modules: list["ModuleResponse"] = []


class ModuleCreate(BaseModel):
    name: str
    description: str = ""
    domain_id: uuid.UUID


class ModuleResponse(BaseModel):
    id: uuid.UUID
    name: str
    description: str
    domain_id: uuid.UUID
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class ModuleWithTopics(ModuleResponse):
    topics: list["TopicResponse"] = []


class TopicCreate(BaseModel):
    name: str
    description: str = ""
    module_id: uuid.UUID
    difficulty: str = "medium"


class TopicUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    difficulty: str | None = None
    is_active: bool | None = None


class TopicResponse(BaseModel):
    id: uuid.UUID
    name: str
    description: str
    module_id: uuid.UUID
    difficulty: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}
