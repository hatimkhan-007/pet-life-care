\set ON_ERROR_STOP off
insert into "User"(id,email,"passwordHash","fullName","updatedAt") values ('00000000-0000-0000-0000-000000000001','a@test.invalid','x','T',now());
insert into "Customer"(id,"fullName",phone,"updatedAt") values ('00000000-0000-0000-0000-000000000002','Test','923000000000',now());
insert into "Pet"(id,"customerId",name,species,"updatedAt") values ('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000002','Rex','DOG',now());
insert into "Service"(id,name,slug,description,"updatedAt") values ('00000000-0000-0000-0000-000000000004','S','s','d',now());
\echo --- A: first booking (expect OK)
insert into "Appointment"(reference,"customerId","petId","serviceId","startsAt","endsAt","updatedAt") values ('R1','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000004','2026-12-10 14:00+05','2026-12-10 14:30+05',now());
\echo --- B: overlapping (expect exclusion violation)
insert into "Appointment"(reference,"customerId","petId","serviceId","startsAt","endsAt","updatedAt") values ('R2','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000004','2026-12-10 14:15+05','2026-12-10 14:45+05',now());
\echo --- C: adjacent (expect OK)
insert into "Appointment"(reference,"customerId","petId","serviceId","startsAt","endsAt","updatedAt") values ('R3','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000004','2026-12-10 14:30+05','2026-12-10 15:00+05',now());
\echo --- D: cancel R1 then rebook its slot (expect OK)
update "Appointment" set status='CANCELLED' where reference='R1';
insert into "Appointment"(reference,"customerId","petId","serviceId","startsAt","endsAt","updatedAt") values ('R4','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000004','2026-12-10 14:00+05','2026-12-10 14:30+05',now());
\echo --- E: end before start (expect check violation)
insert into "Appointment"(reference,"customerId","petId","serviceId","startsAt","endsAt","updatedAt") values ('R5','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000004','2026-12-11 14:30+05','2026-12-11 14:00+05',now());
\echo --- F: audit insert OK, update/delete/truncate blocked
insert into "AuditLog"(action,"entityType") values ('TEST','X');
update "AuditLog" set action='HACK';
delete from "AuditLog";
truncate "AuditLog";
select action from "AuditLog";
\echo --- G: duplicate customer phone (expect unique violation)
insert into "Customer"("fullName",phone,"updatedAt") values ('Dup','923000000000',now());
\echo --- H: rating 9 (expect check violation)
insert into "Review"("authorName",rating,body) values ('n',9,'b');
