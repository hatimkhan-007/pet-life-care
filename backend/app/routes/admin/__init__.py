"""Everything under /api/v1/admin requires a valid session AND a CSRF token on writes; each route adds its own permission."""
from fastapi import APIRouter, Depends

from ...deps import require_csrf
from . import appointments, content, people, system

router = APIRouter(dependencies=[Depends(require_csrf)])
router.include_router(appointments.router, prefix="/appointments")
router.include_router(people.router)
router.include_router(content.router)
router.include_router(system.router)
