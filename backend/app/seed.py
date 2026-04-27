"""Seed script to populate initial domains, modules, and topics."""

import asyncio
import logging

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import Base, async_session, engine
from app.models.topic import Domain, Module, Topic
from app.models.user import User
from app.services.auth_service import hash_password

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

SEED_DATA = {
    "Programming": {
        "description": "Programming languages and fundamentals",
        "modules": {
            "Python": {
                "description": "Python programming language",
                "topics": [
                    ("Python Basics", "Variables, data types, operators", "easy"),
                    ("Control Flow", "Loops, conditionals, exceptions", "easy"),
                    ("Functions & Modules", "Functions, decorators, modules", "medium"),
                    ("OOP in Python", "Classes, inheritance, polymorphism", "medium"),
                    ("Data Structures", "Lists, dicts, sets, tuples", "medium"),
                    ("File Handling", "Reading/writing files, CSV, JSON", "easy"),
                    ("Advanced Python", "Generators, context managers, metaclasses", "hard"),
                ],
            },
        },
    },
    "Cloud Computing": {
        "description": "Cloud platforms and services",
        "modules": {
            "Cloud Basics": {
                "description": "Cloud computing fundamentals",
                "topics": [
                    ("Cloud Concepts", "IaaS, PaaS, SaaS, deployment models", "easy"),
                    ("AWS Fundamentals", "EC2, S3, IAM, VPC basics", "medium"),
                    ("Azure Fundamentals", "VMs, Storage, AD basics", "medium"),
                    ("Cloud Security", "Security groups, encryption, IAM", "hard"),
                ],
            },
        },
    },
    "Shell Scripting": {
        "description": "Command line and shell scripting",
        "modules": {
            "Bash": {
                "description": "Bash shell scripting",
                "topics": [
                    ("Shell Basics", "Commands, navigation, file operations", "easy"),
                    ("Shell Scripts", "Variables, conditionals, loops in bash", "medium"),
                    ("Text Processing", "grep, sed, awk, pipes", "medium"),
                    ("Advanced Shell", "Process mgmt, signals, cron", "hard"),
                ],
            },
        },
    },
    "Artificial Intelligence": {
        "description": "AI and machine learning concepts",
        "modules": {
            "AI Basics": {
                "description": "Introduction to AI concepts",
                "topics": [
                    ("AI Fundamentals", "History, types, applications of AI", "easy"),
                    (
                        "Machine Learning Basics",
                        "Supervised, unsupervised, reinforcement",
                        "medium",
                    ),
                    ("Neural Networks", "Perceptrons, activation functions, backprop", "hard"),
                    ("NLP Basics", "Tokenization, embeddings, transformers", "hard"),
                ],
            },
        },
    },
}


async def seed_database():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with async_session() as db:
        existing = await db.execute(select(Domain).limit(1))
        if existing.scalar_one_or_none():
            logger.info("Database already seeded, skipping")
            return

        await _seed_admin(db)
        await _seed_topics(db)
        await db.commit()
        logger.info("Database seeded successfully")


async def _seed_admin(db: AsyncSession):
    admin = User(
        name="Admin",
        email="admin@ailms.com",
        hashed_password=hash_password("admin123"),
        role="admin",
        skill_level="advanced",
    )
    db.add(admin)
    await db.flush()
    logger.info("Admin user created: admin@ailms.com / admin123")


async def _seed_topics(db: AsyncSession):
    for domain_name, domain_data in SEED_DATA.items():
        domain = Domain(name=domain_name, description=domain_data["description"])
        db.add(domain)
        await db.flush()
        await db.refresh(domain)

        for module_name, module_data in domain_data["modules"].items():
            module = Module(
                name=module_name,
                description=module_data["description"],
                domain_id=domain.id,
            )
            db.add(module)
            await db.flush()
            await db.refresh(module)

            for topic_name, topic_desc, difficulty in module_data["topics"]:
                topic = Topic(
                    name=topic_name,
                    description=topic_desc,
                    module_id=module.id,
                    difficulty=difficulty,
                )
                db.add(topic)

        logger.info("Seeded domain: %s", domain_name)

    await db.flush()


if __name__ == "__main__":
    asyncio.run(seed_database())
