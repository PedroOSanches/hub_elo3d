from fastapi import APIRouter

from .network_route import network_router

router = APIRouter()

router.include_router(network_router)