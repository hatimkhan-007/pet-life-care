import pytest
from pydantic import ValidationError

from app.schemas.admin import LocationBody, SettingsBody, validate_opening_hours
from app.schemas.auth import password_problems
from app.schemas.booking import ChangeRequestBody, ContactBody, PublicBooking

VALID = {
    "customer": {"fullName": "Test Owner", "phone": "0300 0000000"},
    "pet": {"name": "Rex", "species": "DOG"},
    "serviceId": "11111111-1111-4111-8111-111111111111",
    "startsAt": "2026-12-10T09:00:00.000Z",
}


def ok(model, data) -> bool:
    try:
        model.model_validate(data)
        return True
    except ValidationError:
        return False


class TestBooking:
    def test_accepts_valid_booking_and_normalises_phone(self):
        b = PublicBooking.model_validate(VALID)
        assert b.customer.phone == "923000000000"

    def test_rejects_bad_species_phone_and_honeypot(self):
        assert not ok(PublicBooking, {**VALID, "pet": {"name": "x", "species": "DRAGON"}})
        assert not ok(PublicBooking, {**VALID, "customer": {"fullName": "Test", "phone": "nope"}})
        assert not ok(PublicBooking, {**VALID, "website": "http://spam"})

    def test_rejects_non_uuid_service_id_and_naive_datetime(self):
        assert not ok(PublicBooking, {**VALID, "serviceId": "1 OR 1=1"})
        assert not ok(PublicBooking, {**VALID, "startsAt": "2026-12-10 14:00"})

    def test_reschedule_requires_new_time(self):
        base = {"reference": "plc-aaaaaa", "phone": "0300 0000000"}
        assert not ok(ChangeRequestBody, {**base, "type": "RESCHEDULE"})
        assert ok(ChangeRequestBody, {**base, "type": "CANCEL"})
        assert ChangeRequestBody.model_validate({**base, "type": "CANCEL"}).reference == "PLC-AAAAAA"

    def test_contact_form_requires_a_real_message(self):
        assert not ok(ContactBody, {"name": "Al", "email": "a@b.co", "message": "short"})
        assert ok(ContactBody, {"name": "Ali", "email": "a@b.co", "message": "Hello, I have a question."})

    def test_error_locations_use_camel_case_aliases(self):
        with pytest.raises(ValidationError) as exc:
            PublicBooking.model_validate({**VALID, "serviceId": "bad"})
        assert exc.value.errors()[0]["loc"] == ("serviceId",)


class TestPasswordPolicy:
    def test_enforces_strength(self):
        assert password_problems("short1A")
        assert password_problems("alllowercase12345")
        assert password_problems("Str0ngPassphrase!") == []


class TestAdmin:
    @staticmethod
    def day(d, **over):
        return {"dayOfWeek": d, "opensAt": "14:00", "closesAt": "22:00", "isClosed": False, **over}

    def test_opening_hours_need_7_valid_days(self):
        assert len(validate_opening_hours([self.day(d) for d in range(7)])) == 7
        with pytest.raises(ValueError):
            validate_opening_hours([self.day(d) for d in range(2)])
        with pytest.raises(ValueError):
            validate_opening_hours([self.day(d) for d in range(6)] + [self.day(6, closesAt="10:00")])

    def test_settings_validates_timezone_whatsapp_and_slot_interval(self):
        assert not ok(SettingsBody, {"timezone": "Mars/Base"})
        assert not ok(SettingsBody, {"timezone": "Asia/Karachi", "slotIntervalMinutes": 25})
        r = SettingsBody.model_validate({"whatsappNumber": "+92 300 0000000"})
        assert r.whatsapp_number == "923000000000"
        assert SettingsBody.model_validate({"clinicName": "Clinic"}).model_dump(exclude_unset=True) == {"clinic_name": "Clinic"}

    def test_location_bounds(self):
        assert not ok(LocationBody, {"label": "Clinic", "address": "Raiwind Road", "latitude": 91, "longitude": 74})
        assert ok(LocationBody, {"label": "Clinic", "address": "Raiwind Road", "latitude": 31.4, "longitude": 74.2})
