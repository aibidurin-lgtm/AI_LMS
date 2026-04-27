import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.middleware.auth import get_current_user, require_admin
from app.models.topic import Domain, Module, Topic
from app.models.user import User
from app.schemas.topic import (
    DomainCreate,
    DomainResponse,
    DomainWithModules,
    ModuleCreate,
    ModuleResponse,
    ModuleWithTopics,
    TopicCreate,
    TopicResponse,
    TopicUpdate,
)

router = APIRouter(prefix="/api/topics", tags=["Topics"])


@router.get("/domains", response_model=list[DomainWithModules])
async def list_domains(
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Domain)
        .where(Domain.is_active.is_(True))
        .options(selectinload(Domain.modules).selectinload(Module.topics))
    )
    domains = result.scalars().all()
    return [DomainWithModules.model_validate(d) for d in domains]


@router.post("/domains", response_model=DomainResponse, status_code=status.HTTP_201_CREATED)
async def create_domain(
    data: DomainCreate,
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    domain = Domain(name=data.name, description=data.description)
    db.add(domain)
    await db.flush()
    await db.refresh(domain)
    return DomainResponse.model_validate(domain)


@router.post("/modules", response_model=ModuleResponse, status_code=status.HTTP_201_CREATED)
async def create_module(
    data: ModuleCreate,
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    domain = await db.execute(select(Domain).where(Domain.id == data.domain_id))
    if not domain.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Domain not found")

    module = Module(name=data.name, description=data.description, domain_id=data.domain_id)
    db.add(module)
    await db.flush()
    await db.refresh(module)
    return ModuleResponse.model_validate(module)


@router.get("/modules/{module_id}", response_model=ModuleWithTopics)
async def get_module(
    module_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Module)
        .where(Module.id == module_id)
        .options(selectinload(Module.topics))
    )
    module = result.scalar_one_or_none()
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    return ModuleWithTopics.model_validate(module)


@router.get("", response_model=list[TopicResponse])
async def list_topics(
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    result = await db.execute(select(Topic).where(Topic.is_active.is_(True)))
    topics = result.scalars().all()
    return [TopicResponse.model_validate(t) for t in topics]


@router.post("", response_model=TopicResponse, status_code=status.HTTP_201_CREATED)
async def create_topic(
    data: TopicCreate,
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    module = await db.execute(select(Module).where(Module.id == data.module_id))
    if not module.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Module not found")

    topic = Topic(
        name=data.name,
        description=data.description,
        module_id=data.module_id,
        difficulty=data.difficulty,
    )
    db.add(topic)
    await db.flush()
    await db.refresh(topic)
    return TopicResponse.model_validate(topic)


@router.patch("/{topic_id}", response_model=TopicResponse)
async def update_topic(
    topic_id: uuid.UUID,
    data: TopicUpdate,
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    result = await db.execute(select(Topic).where(Topic.id == topic_id))
    topic = result.scalar_one_or_none()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(topic, field, value)

    await db.flush()
    await db.refresh(topic)
    return TopicResponse.model_validate(topic)
