from app.domain.access import has_permission, permissions_for
from app.permissions import PERMISSIONS


def test_receptionist_manages_appointments_but_not_clinical_notes():
    assert has_permission(["RECEPTIONIST"], "appointments:write")
    assert not has_permission(["RECEPTIONIST"], "pets:notes")


def test_only_super_admin_manages_users():
    assert not has_permission(["ADMIN"], "users:manage")
    assert has_permission(["SUPER_ADMIN"], "users:manage")


def test_veterinarian_cannot_edit_settings_and_unknown_role_gets_nothing():
    assert not has_permission(["VETERINARIAN"], "settings:manage")
    assert not has_permission(["HACKER"], "dashboard:read")


def test_permissions_for_merges_roles_without_duplicates():
    perms = permissions_for(["RECEPTIONIST", "VETERINARIAN"])
    assert len(perms) == len(set(perms))
    assert "pets:notes" in perms and "messages:manage" in perms
    assert set(permissions_for(["SUPER_ADMIN"])) == set(PERMISSIONS)
