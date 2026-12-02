#!/usr/bin/env bash
# Commits and pushes every file of the Pet Life Care project one by one.
# Usage: run from the project root:  bash scripts/commit-all-files.sh
set -e

cd "$(dirname "$0")/.."

git add ".env.example"
git commit -m "Add .env.example to project root"
git push

git add ".gitignore"
git commit -m "Add .gitignore to project root"
git push

git add "README.md"
git commit -m "Add README.md to project root"
git push

git add "docker-compose.yml"
git commit -m "Add docker-compose.yml to project root"
git push

git add "package.json"
git commit -m "Add package.json to project root"
git push

git add "backend/.dockerignore"
git commit -m "Add .dockerignore to backend"
git push

git add "backend/.env.example"
git commit -m "Add .env.example to backend"
git push

git add "backend/Dockerfile"
git commit -m "Add Dockerfile to backend"
git push

git add "backend/README.md"
git commit -m "Add README.md to backend"
git push

git add "backend/alembic.ini"
git commit -m "Add alembic.ini to backend"
git push

git add "backend/alembic/env.py"
git commit -m "Add env.py to backend/alembic"
git push

git add "backend/alembic/script.py.mako"
git commit -m "Add script.py.mako to backend/alembic"
git push

git add "backend/alembic/sql/0001_init.sql"
git commit -m "Add 0001_init.sql to backend/alembic/sql"
git push

git add "backend/alembic/sql/0002_booking_integrity_and_audit_immutability.sql"
git commit -m "Add 0002_booking_integrity_and_audit_immutability.sql to backend/alembic/sql"
git push

git add "backend/alembic/versions/0001_init.py"
git commit -m "Add 0001_init.py to backend/alembic/versions"
git push

git add "backend/alembic/versions/0002_booking_integrity.py"
git commit -m "Add 0002_booking_integrity.py to backend/alembic/versions"
git push

git add "backend/app/__init__.py"
git commit -m "Add __init__.py to backend/app"
git push

git add "backend/app/config.py"
git commit -m "Add config.py to backend/app"
git push

git add "backend/app/db.py"
git commit -m "Add db.py to backend/app"
git push

git add "backend/app/deps.py"
git commit -m "Add deps.py to backend/app"
git push

git add "backend/app/domain/__init__.py"
git commit -m "Add __init__.py to backend/app/domain"
git push

git add "backend/app/domain/access.py"
git commit -m "Add access.py to backend/app/domain"
git push

git add "backend/app/domain/slots.py"
git commit -m "Add slots.py to backend/app/domain"
git push

git add "backend/app/domain/template.py"
git commit -m "Add template.py to backend/app/domain"
git push

git add "backend/app/domain/transitions.py"
git commit -m "Add transitions.py to backend/app/domain"
git push

git add "backend/app/integrations/__init__.py"
git commit -m "Add __init__.py to backend/app/integrations"
git push

git add "backend/app/integrations/email.py"
git commit -m "Add email.py to backend/app/integrations"
git push

git add "backend/app/integrations/geocode.py"
git commit -m "Add geocode.py to backend/app/integrations"
git push

git add "backend/app/integrations/whatsapp.py"
git commit -m "Add whatsapp.py to backend/app/integrations"
git push

git add "backend/app/main.py"
git commit -m "Add main.py to backend/app"
git push

git add "backend/app/models.py"
git commit -m "Add models.py to backend/app"
git push

git add "backend/app/permissions.py"
git commit -m "Add permissions.py to backend/app"
git push

git add "backend/app/routes/__init__.py"
git commit -m "Add __init__.py to backend/app/routes"
git push

git add "backend/app/routes/admin/__init__.py"
git commit -m "Add __init__.py to backend/app/routes/admin"
git push

git add "backend/app/routes/admin/appointments.py"
git commit -m "Add appointments.py to backend/app/routes/admin"
git push

git add "backend/app/routes/admin/content.py"
git commit -m "Add content.py to backend/app/routes/admin"
git push

git add "backend/app/routes/admin/people.py"
git commit -m "Add people.py to backend/app/routes/admin"
git push

git add "backend/app/routes/admin/system.py"
git commit -m "Add system.py to backend/app/routes/admin"
git push

git add "backend/app/routes/auth.py"
git commit -m "Add auth.py to backend/app/routes"
git push

git add "backend/app/routes/public.py"
git commit -m "Add public.py to backend/app/routes"
git push

git add "backend/app/schemas/__init__.py"
git commit -m "Add __init__.py to backend/app/schemas"
git push

git add "backend/app/schemas/admin.py"
git commit -m "Add admin.py to backend/app/schemas"
git push

git add "backend/app/schemas/auth.py"
git commit -m "Add auth.py to backend/app/schemas"
git push

git add "backend/app/schemas/booking.py"
git commit -m "Add booking.py to backend/app/schemas"
git push

git add "backend/app/schemas/common.py"
git commit -m "Add common.py to backend/app/schemas"
git push

git add "backend/app/scripts/__init__.py"
git commit -m "Add __init__.py to backend/app/scripts"
git push

git add "backend/app/scripts/create_admin.py"
git commit -m "Add create_admin.py to backend/app/scripts"
git push

git add "backend/app/scripts/seed.py"
git commit -m "Add seed.py to backend/app/scripts"
git push

git add "backend/app/security.py"
git commit -m "Add security.py to backend/app"
git push

git add "backend/app/services/__init__.py"
git commit -m "Add __init__.py to backend/app/services"
git push

git add "backend/app/services/audit.py"
git commit -m "Add audit.py to backend/app/services"
git push

git add "backend/app/services/auth.py"
git commit -m "Add auth.py to backend/app/services"
git push

git add "backend/app/services/booking.py"
git commit -m "Add booking.py to backend/app/services"
git push

git add "backend/app/services/media.py"
git commit -m "Add media.py to backend/app/services"
git push

git add "backend/app/services/notify.py"
git commit -m "Add notify.py to backend/app/services"
git push

git add "backend/app/services/settings.py"
git commit -m "Add settings.py to backend/app/services"
git push

git add "backend/app/utils/__init__.py"
git commit -m "Add __init__.py to backend/app/utils"
git push

git add "backend/app/utils/crypto.py"
git commit -m "Add crypto.py to backend/app/utils"
git push

git add "backend/app/utils/errors.py"
git commit -m "Add errors.py to backend/app/utils"
git push

git add "backend/app/utils/image_sniff.py"
git commit -m "Add image_sniff.py to backend/app/utils"
git push

git add "backend/app/utils/phone.py"
git commit -m "Add phone.py to backend/app/utils"
git push

git add "backend/app/utils/serialize.py"
git commit -m "Add serialize.py to backend/app/utils"
git push

git add "backend/app/utils/time.py"
git commit -m "Add time.py to backend/app/utils"
git push

git add "backend/app/validation.py"
git commit -m "Add validation.py to backend/app"
git push

git add "backend/pytest.ini"
git commit -m "Add pytest.ini to backend"
git push

git add "backend/requirements-dev.txt"
git commit -m "Add requirements-dev.txt to backend"
git push

git add "backend/requirements.txt"
git commit -m "Add requirements.txt to backend"
git push

git add "backend/tests/conftest.py"
git commit -m "Add conftest.py to backend/tests"
git push

git add "backend/tests/db/constraints.sql"
git commit -m "Add constraints.sql to backend/tests/db"
git push

git add "backend/tests/integration/test_api.py"
git commit -m "Add test_api.py to backend/tests/integration"
git push

git add "backend/tests/unit/test_access.py"
git commit -m "Add test_access.py to backend/tests/unit"
git push

git add "backend/tests/unit/test_config.py"
git commit -m "Add test_config.py to backend/tests/unit"
git push

git add "backend/tests/unit/test_image_sniff.py"
git commit -m "Add test_image_sniff.py to backend/tests/unit"
git push

git add "backend/tests/unit/test_phone.py"
git commit -m "Add test_phone.py to backend/tests/unit"
git push

git add "backend/tests/unit/test_slots.py"
git commit -m "Add test_slots.py to backend/tests/unit"
git push

git add "backend/tests/unit/test_template.py"
git commit -m "Add test_template.py to backend/tests/unit"
git push

git add "backend/tests/unit/test_time.py"
git commit -m "Add test_time.py to backend/tests/unit"
git push

git add "backend/tests/unit/test_transitions.py"
git commit -m "Add test_transitions.py to backend/tests/unit"
git push

git add "backend/tests/unit/test_validators.py"
git commit -m "Add test_validators.py to backend/tests/unit"
git push

git add "docs/ADMIN_GUIDE.md"
git commit -m "Add ADMIN_GUIDE.md to docs"
git push

git add "docs/API_REFERENCE.md"
git commit -m "Add API_REFERENCE.md to docs"
git push

git add "docs/APPOINTMENT_SYSTEM.md"
git commit -m "Add APPOINTMENT_SYSTEM.md to docs"
git push

git add "docs/AUTHENTICATION_AND_SECURITY.md"
git commit -m "Add AUTHENTICATION_AND_SECURITY.md to docs"
git push

git add "docs/BACKEND_GUIDE.md"
git commit -m "Add BACKEND_GUIDE.md to docs"
git push

git add "docs/DATABASE_SCHEMA.md"
git commit -m "Add DATABASE_SCHEMA.md to docs"
git push

git add "docs/DEPLOYMENT_GUIDE.md"
git commit -m "Add DEPLOYMENT_GUIDE.md to docs"
git push

git add "docs/DEVELOPMENT_SETUP.md"
git commit -m "Add DEVELOPMENT_SETUP.md to docs"
git push

git add "docs/FRONTEND_GUIDE.md"
git commit -m "Add FRONTEND_GUIDE.md to docs"
git push

git add "docs/GIT_WORKFLOW.md"
git commit -m "Add GIT_WORKFLOW.md to docs"
git push

git add "docs/IMPLEMENTATION_STATUS.md"
git commit -m "Add IMPLEMENTATION_STATUS.md to docs"
git push

git add "docs/MAP_AND_LOCATION.md"
git commit -m "Add MAP_AND_LOCATION.md to docs"
git push

git add "docs/PROJECT_OVERVIEW.md"
git commit -m "Add PROJECT_OVERVIEW.md to docs"
git push

git add "docs/README.md"
git commit -m "Add README.md to docs"
git push

git add "docs/SYSTEM_ARCHITECTURE.md"
git commit -m "Add SYSTEM_ARCHITECTURE.md to docs"
git push

git add "docs/TESTING_GUIDE.md"
git commit -m "Add TESTING_GUIDE.md to docs"
git push

git add "docs/WHATSAPP_INTEGRATION.md"
git commit -m "Add WHATSAPP_INTEGRATION.md to docs"
git push

git add "e2e/public.spec.js"
git commit -m "Add public.spec.js to e2e"
git push

git add "frontend/.dockerignore"
git commit -m "Add .dockerignore to frontend"
git push

git add "frontend/.env.example"
git commit -m "Add .env.example to frontend"
git push

git add "frontend/Dockerfile"
git commit -m "Add Dockerfile to frontend"
git push

git add "frontend/components.json"
git commit -m "Add components.json to frontend"
git push

git add "frontend/index.html"
git commit -m "Add index.html to frontend"
git push

git add "frontend/jsconfig.json"
git commit -m "Add jsconfig.json to frontend"
git push

git add "frontend/nginx/default.conf"
git commit -m "Add default.conf to frontend/nginx"
git push

git add "frontend/package.json"
git commit -m "Add package.json to frontend"
git push

git add "frontend/playwright.config.js"
git commit -m "Add playwright.config.js to frontend"
git push

git add "frontend/public/favicon.svg"
git commit -m "Add favicon.svg to frontend/public"
git push

git add "frontend/public/images/hero-dog-cat.jpg"
git commit -m "Add hero-dog-cat.jpg to frontend/public/images"
git push

git add "frontend/public/robots.txt"
git commit -m "Add robots.txt to frontend/public"
git push

git add "frontend/src/App.jsx"
git commit -m "Add App.jsx to frontend/src"
git push

git add "frontend/src/components/common/BackgroundAnimation.jsx"
git commit -m "Add BackgroundAnimation.jsx to frontend/src/components/common"
git push

git add "frontend/src/components/common/ClinicMap.jsx"
git commit -m "Add ClinicMap.jsx to frontend/src/components/common"
git push

git add "frontend/src/components/common/ErrorBoundary.jsx"
git commit -m "Add ErrorBoundary.jsx to frontend/src/components/common"
git push

git add "frontend/src/components/common/ProtectedRoute.jsx"
git commit -m "Add ProtectedRoute.jsx to frontend/src/components/common"
git push

git add "frontend/src/components/common/Seo.jsx"
git commit -m "Add Seo.jsx to frontend/src/components/common"
git push

git add "frontend/src/components/common/States.jsx"
git commit -m "Add States.jsx to frontend/src/components/common"
git push

git add "frontend/src/components/common/States.test.jsx"
git commit -m "Add States.test.jsx to frontend/src/components/common"
git push

git add "frontend/src/components/common/VetIllustration.jsx"
git commit -m "Add VetIllustration.jsx to frontend/src/components/common"
git push

git add "frontend/src/components/common/WhatsAppButton.jsx"
git commit -m "Add WhatsAppButton.jsx to frontend/src/components/common"
git push

git add "frontend/src/components/ui/badge.jsx"
git commit -m "Add badge.jsx to frontend/src/components/ui"
git push

git add "frontend/src/components/ui/button.jsx"
git commit -m "Add button.jsx to frontend/src/components/ui"
git push

git add "frontend/src/components/ui/card.jsx"
git commit -m "Add card.jsx to frontend/src/components/ui"
git push

git add "frontend/src/components/ui/dialog.jsx"
git commit -m "Add dialog.jsx to frontend/src/components/ui"
git push

git add "frontend/src/components/ui/form.jsx"
git commit -m "Add form.jsx to frontend/src/components/ui"
git push

git add "frontend/src/components/ui/table.jsx"
git commit -m "Add table.jsx to frontend/src/components/ui"
git push

git add "frontend/src/components/ui/toast.jsx"
git commit -m "Add toast.jsx to frontend/src/components/ui"
git push

git add "frontend/src/context/AuthContext.jsx"
git commit -m "Add AuthContext.jsx to frontend/src/context"
git push

git add "frontend/src/hooks/useSite.js"
git commit -m "Add useSite.js to frontend/src/hooks"
git push

git add "frontend/src/index.css"
git commit -m "Add index.css to frontend/src"
git push

git add "frontend/src/layouts/AdminLayout.jsx"
git commit -m "Add AdminLayout.jsx to frontend/src/layouts"
git push

git add "frontend/src/layouts/PublicLayout.jsx"
git commit -m "Add PublicLayout.jsx to frontend/src/layouts"
git push

git add "frontend/src/lib/api.js"
git commit -m "Add api.js to frontend/src/lib"
git push

git add "frontend/src/lib/format.js"
git commit -m "Add format.js to frontend/src/lib"
git push

git add "frontend/src/lib/format.test.js"
git commit -m "Add format.test.js to frontend/src/lib"
git push

git add "frontend/src/lib/types.js"
git commit -m "Add types.js to frontend/src/lib"
git push

git add "frontend/src/lib/utils.js"
git commit -m "Add utils.js to frontend/src/lib"
git push

git add "frontend/src/main.jsx"
git commit -m "Add main.jsx to frontend/src"
git push

git add "frontend/src/pages/admin/Appointments.jsx"
git commit -m "Add Appointments.jsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Audit.jsx"
git commit -m "Add Audit.jsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/BlogAdmin.jsx"
git commit -m "Add BlogAdmin.jsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Customers.jsx"
git commit -m "Add Customers.jsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Dashboard.jsx"
git commit -m "Add Dashboard.jsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Location.jsx"
git commit -m "Add Location.jsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Login.jsx"
git commit -m "Add Login.jsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Messages.jsx"
git commit -m "Add Messages.jsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Pets.jsx"
git commit -m "Add Pets.jsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/ReviewsAdmin.jsx"
git commit -m "Add ReviewsAdmin.jsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Services.jsx"
git commit -m "Add Services.jsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Settings.jsx"
git commit -m "Add Settings.jsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Users.jsx"
git commit -m "Add Users.jsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/_kit.jsx"
git commit -m "Add _kit.jsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/public/About.jsx"
git commit -m "Add About.jsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/Blog.jsx"
git commit -m "Add Blog.jsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/BlogPost.jsx"
git commit -m "Add BlogPost.jsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/Booking.jsx"
git commit -m "Add Booking.jsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/Contact.jsx"
git commit -m "Add Contact.jsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/Home.jsx"
git commit -m "Add Home.jsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/ManageBooking.jsx"
git commit -m "Add ManageBooking.jsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/NotFound.jsx"
git commit -m "Add NotFound.jsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/Reviews.jsx"
git commit -m "Add Reviews.jsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/Services.jsx"
git commit -m "Add Services.jsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/_parts.jsx"
git commit -m "Add _parts.jsx to frontend/src/pages/public"
git push

git add "frontend/src/test/placeholder.test.jsx"
git commit -m "Add placeholder.test.jsx to frontend/src/test"
git push

git add "frontend/src/test/setup.js"
git commit -m "Add setup.js to frontend/src/test"
git push

git add "frontend/vite.config.js"
git commit -m "Add vite.config.js to frontend"
git push

git add "scripts/commit-all-files.sh"
git commit -m "Add commit-all-files.sh to scripts"
git push

git add "scripts/commit-each-file.sh"
git commit -m "Add commit-each-file.sh to scripts"
git push
