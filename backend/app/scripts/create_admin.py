"""Create (or reset) the super administrator.

Usage:  ADMIN_EMAIL=you@clinic.com ADMIN_PASSWORD='...' python -m app.scripts.create_admin
The password is never printed.
"""
from __future__ import annotations

import os
import sys

from sqlalchemy import select

from ..db import new_session
from ..models import Role, User, UserRole
from ..schemas.auth import password_problems
from ..services.auth import hash_password


def main() -> int:
    email = (os.environ.get("ADMIN_EMAIL") or "").strip().lower()
    pw = os.environ.get("ADMIN_PASSWORD")
    if not email or not pw:
        print("Set ADMIN_EMAIL and ADMIN_PASSWORD", file=sys.stderr)
        return 1
    problems = password_problems(pw)
    if problems:
        print("Weak password: " + ", ".join(problems), file=sys.stderr)
        return 1

    db = new_session()
    try:
        role = db.execute(select(Role).where(Role.name == "SUPER_ADMIN")).scalar_one_or_none()
        if role is None:
            print("Run `python -m app.scripts.seed` first", file=sys.stderr)
            return 1
        user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
        if user is None:
            user = User(email=email, full_name="Clinic Administrator", password_hash=hash_password(pw))
            user.roles.append(UserRole(role_id=role.id))
            db.add(user)
        else:
            user.password_hash = hash_password(pw)
            user.is_active = True
            user.failed_logins = 0
            user.locked_until = None
        db.commit()
        print(f"Super admin ready: {email}")
        return 0
    except Exception as exc:  # noqa: BLE001
        db.rollback()
        print(str(exc), file=sys.stderr)
        return 1
    finally:
        db.close()


if __name__ == "__main__":
    sys.exit(main())
