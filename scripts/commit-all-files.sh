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

git add "backend/package.json"
git commit -m "Add package.json to backend"
git push

git add "backend/prisma/migrations/20261201000000_init/migration.sql"
git commit -m "Add migration.sql to backend/prisma/migrations/20261201000000_init"
git push

git add "backend/prisma/migrations/20261201000100_booking_integrity_and_audit_immutability/migration.sql"
git commit -m "Add migration.sql to backend/prisma/migrations/20261201000100_booking_integrity_and_audit_immutability"
git push

git add "backend/prisma/migrations/migration_lock.toml"
git commit -m "Add migration_lock.toml to backend/prisma/migrations"
git push

git add "backend/prisma/schema.prisma"
git commit -m "Add schema.prisma to backend/prisma"
git push

git add "backend/prisma/seed.ts"
git commit -m "Add seed.ts to backend/prisma"
git push

git add "backend/src/app.ts"
git commit -m "Add app.ts to backend/src"
git push

git add "backend/src/config/env.ts"
git commit -m "Add env.ts to backend/src/config"
git push

git add "backend/src/config/permissions.ts"
git commit -m "Add permissions.ts to backend/src/config"
git push

git add "backend/src/db.ts"
git commit -m "Add db.ts to backend/src"
git push

git add "backend/src/domain/access.ts"
git commit -m "Add access.ts to backend/src/domain"
git push

git add "backend/src/domain/slots.ts"
git commit -m "Add slots.ts to backend/src/domain"
git push

git add "backend/src/domain/template.ts"
git commit -m "Add template.ts to backend/src/domain"
git push

git add "backend/src/domain/transitions.ts"
git commit -m "Add transitions.ts to backend/src/domain"
git push

git add "backend/src/integrations/email.ts"
git commit -m "Add email.ts to backend/src/integrations"
git push

git add "backend/src/integrations/geocode.ts"
git commit -m "Add geocode.ts to backend/src/integrations"
git push

git add "backend/src/integrations/whatsapp.ts"
git commit -m "Add whatsapp.ts to backend/src/integrations"
git push

git add "backend/src/middleware/auth.ts"
git commit -m "Add auth.ts to backend/src/middleware"
git push

git add "backend/src/middleware/errors.ts"
git commit -m "Add errors.ts to backend/src/middleware"
git push

git add "backend/src/middleware/security.ts"
git commit -m "Add security.ts to backend/src/middleware"
git push

git add "backend/src/middleware/validate.ts"
git commit -m "Add validate.ts to backend/src/middleware"
git push

git add "backend/src/routes/admin/appointments.ts"
git commit -m "Add appointments.ts to backend/src/routes/admin"
git push

git add "backend/src/routes/admin/content.ts"
git commit -m "Add content.ts to backend/src/routes/admin"
git push

git add "backend/src/routes/admin/index.ts"
git commit -m "Add index.ts to backend/src/routes/admin"
git push

git add "backend/src/routes/admin/people.ts"
git commit -m "Add people.ts to backend/src/routes/admin"
git push

git add "backend/src/routes/admin/system.ts"
git commit -m "Add system.ts to backend/src/routes/admin"
git push

git add "backend/src/routes/auth.ts"
git commit -m "Add auth.ts to backend/src/routes"
git push

git add "backend/src/routes/public.ts"
git commit -m "Add public.ts to backend/src/routes"
git push

git add "backend/src/scripts/createAdmin.ts"
git commit -m "Add createAdmin.ts to backend/src/scripts"
git push

git add "backend/src/server.ts"
git commit -m "Add server.ts to backend/src"
git push

git add "backend/src/services/audit.ts"
git commit -m "Add audit.ts to backend/src/services"
git push

git add "backend/src/services/auth.ts"
git commit -m "Add auth.ts to backend/src/services"
git push

git add "backend/src/services/booking.ts"
git commit -m "Add booking.ts to backend/src/services"
git push

git add "backend/src/services/media.ts"
git commit -m "Add media.ts to backend/src/services"
git push

git add "backend/src/services/notify.ts"
git commit -m "Add notify.ts to backend/src/services"
git push

git add "backend/src/services/settings.ts"
git commit -m "Add settings.ts to backend/src/services"
git push

git add "backend/src/types/express.d.ts"
git commit -m "Add express.d.ts to backend/src/types"
git push

git add "backend/src/utils/asyncHandler.ts"
git commit -m "Add asyncHandler.ts to backend/src/utils"
git push

git add "backend/src/utils/crypto.ts"
git commit -m "Add crypto.ts to backend/src/utils"
git push

git add "backend/src/utils/errors.ts"
git commit -m "Add errors.ts to backend/src/utils"
git push

git add "backend/src/utils/imageSniff.ts"
git commit -m "Add imageSniff.ts to backend/src/utils"
git push

git add "backend/src/utils/phone.ts"
git commit -m "Add phone.ts to backend/src/utils"
git push

git add "backend/src/utils/time.ts"
git commit -m "Add time.ts to backend/src/utils"
git push

git add "backend/src/validators/admin.ts"
git commit -m "Add admin.ts to backend/src/validators"
git push

git add "backend/src/validators/auth.ts"
git commit -m "Add auth.ts to backend/src/validators"
git push

git add "backend/src/validators/booking.ts"
git commit -m "Add booking.ts to backend/src/validators"
git push

git add "backend/src/validators/common.ts"
git commit -m "Add common.ts to backend/src/validators"
git push

git add "backend/tests/db/constraints.sql"
git commit -m "Add constraints.sql to backend/tests/db"
git push

git add "backend/tests/integration/api.test.ts"
git commit -m "Add api.test.ts to backend/tests/integration"
git push

git add "backend/tests/unit/phone.test.ts"
git commit -m "Add phone.test.ts to backend/tests/unit"
git push

git add "backend/tests/unit/slots.test.ts"
git commit -m "Add slots.test.ts to backend/tests/unit"
git push

git add "backend/tests/unit/time.test.ts"
git commit -m "Add time.test.ts to backend/tests/unit"
git push

git add "backend/tests/unit/transitions.test.ts"
git commit -m "Add transitions.test.ts to backend/tests/unit"
git push

git add "backend/tests/unit/validators.test.ts"
git commit -m "Add validators.test.ts to backend/tests/unit"
git push

git add "backend/tsconfig.build.json"
git commit -m "Add tsconfig.build.json to backend"
git push

git add "backend/tsconfig.json"
git commit -m "Add tsconfig.json to backend"
git push

git add "backend/vitest.config.ts"
git commit -m "Add vitest.config.ts to backend"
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

git add "e2e/public.spec.ts"
git commit -m "Add public.spec.ts to e2e"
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

git add "frontend/nginx/default.conf"
git commit -m "Add default.conf to frontend/nginx"
git push

git add "frontend/package.json"
git commit -m "Add package.json to frontend"
git push

git add "frontend/playwright.config.ts"
git commit -m "Add playwright.config.ts to frontend"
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

git add "frontend/src/App.tsx"
git commit -m "Add App.tsx to frontend/src"
git push

git add "frontend/src/components/common/BackgroundAnimation.tsx"
git commit -m "Add BackgroundAnimation.tsx to frontend/src/components/common"
git push

git add "frontend/src/components/common/ClinicMap.tsx"
git commit -m "Add ClinicMap.tsx to frontend/src/components/common"
git push

git add "frontend/src/components/common/ErrorBoundary.tsx"
git commit -m "Add ErrorBoundary.tsx to frontend/src/components/common"
git push

git add "frontend/src/components/common/ProtectedRoute.tsx"
git commit -m "Add ProtectedRoute.tsx to frontend/src/components/common"
git push

git add "frontend/src/components/common/Seo.tsx"
git commit -m "Add Seo.tsx to frontend/src/components/common"
git push

git add "frontend/src/components/common/States.test.tsx"
git commit -m "Add States.test.tsx to frontend/src/components/common"
git push

git add "frontend/src/components/common/States.tsx"
git commit -m "Add States.tsx to frontend/src/components/common"
git push

git add "frontend/src/components/common/VetIllustration.tsx"
git commit -m "Add VetIllustration.tsx to frontend/src/components/common"
git push

git add "frontend/src/components/common/WhatsAppButton.tsx"
git commit -m "Add WhatsAppButton.tsx to frontend/src/components/common"
git push

git add "frontend/src/components/ui/badge.tsx"
git commit -m "Add badge.tsx to frontend/src/components/ui"
git push

git add "frontend/src/components/ui/button.tsx"
git commit -m "Add button.tsx to frontend/src/components/ui"
git push

git add "frontend/src/components/ui/card.tsx"
git commit -m "Add card.tsx to frontend/src/components/ui"
git push

git add "frontend/src/components/ui/dialog.tsx"
git commit -m "Add dialog.tsx to frontend/src/components/ui"
git push

git add "frontend/src/components/ui/form.tsx"
git commit -m "Add form.tsx to frontend/src/components/ui"
git push

git add "frontend/src/components/ui/table.tsx"
git commit -m "Add table.tsx to frontend/src/components/ui"
git push

git add "frontend/src/components/ui/toast.tsx"
git commit -m "Add toast.tsx to frontend/src/components/ui"
git push

git add "frontend/src/context/AuthContext.tsx"
git commit -m "Add AuthContext.tsx to frontend/src/context"
git push

git add "frontend/src/hooks/useSite.ts"
git commit -m "Add useSite.ts to frontend/src/hooks"
git push

git add "frontend/src/index.css"
git commit -m "Add index.css to frontend/src"
git push

git add "frontend/src/layouts/AdminLayout.tsx"
git commit -m "Add AdminLayout.tsx to frontend/src/layouts"
git push

git add "frontend/src/layouts/PublicLayout.tsx"
git commit -m "Add PublicLayout.tsx to frontend/src/layouts"
git push

git add "frontend/src/lib/api.ts"
git commit -m "Add api.ts to frontend/src/lib"
git push

git add "frontend/src/lib/format.test.ts"
git commit -m "Add format.test.ts to frontend/src/lib"
git push

git add "frontend/src/lib/format.ts"
git commit -m "Add format.ts to frontend/src/lib"
git push

git add "frontend/src/lib/types.ts"
git commit -m "Add types.ts to frontend/src/lib"
git push

git add "frontend/src/lib/utils.ts"
git commit -m "Add utils.ts to frontend/src/lib"
git push

git add "frontend/src/main.tsx"
git commit -m "Add main.tsx to frontend/src"
git push

git add "frontend/src/pages/admin/Appointments.tsx"
git commit -m "Add Appointments.tsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Audit.tsx"
git commit -m "Add Audit.tsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/BlogAdmin.tsx"
git commit -m "Add BlogAdmin.tsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Customers.tsx"
git commit -m "Add Customers.tsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Dashboard.tsx"
git commit -m "Add Dashboard.tsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Location.tsx"
git commit -m "Add Location.tsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Login.tsx"
git commit -m "Add Login.tsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Messages.tsx"
git commit -m "Add Messages.tsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Pets.tsx"
git commit -m "Add Pets.tsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/ReviewsAdmin.tsx"
git commit -m "Add ReviewsAdmin.tsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Services.tsx"
git commit -m "Add Services.tsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Settings.tsx"
git commit -m "Add Settings.tsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/Users.tsx"
git commit -m "Add Users.tsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/admin/_kit.tsx"
git commit -m "Add _kit.tsx to frontend/src/pages/admin"
git push

git add "frontend/src/pages/public/About.tsx"
git commit -m "Add About.tsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/Blog.tsx"
git commit -m "Add Blog.tsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/BlogPost.tsx"
git commit -m "Add BlogPost.tsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/Booking.tsx"
git commit -m "Add Booking.tsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/Contact.tsx"
git commit -m "Add Contact.tsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/Home.tsx"
git commit -m "Add Home.tsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/ManageBooking.tsx"
git commit -m "Add ManageBooking.tsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/NotFound.tsx"
git commit -m "Add NotFound.tsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/Reviews.tsx"
git commit -m "Add Reviews.tsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/Services.tsx"
git commit -m "Add Services.tsx to frontend/src/pages/public"
git push

git add "frontend/src/pages/public/_parts.tsx"
git commit -m "Add _parts.tsx to frontend/src/pages/public"
git push

git add "frontend/src/test/placeholder.test.tsx"
git commit -m "Add placeholder.test.tsx to frontend/src/test"
git push

git add "frontend/src/test/setup.ts"
git commit -m "Add setup.ts to frontend/src/test"
git push

git add "frontend/tsconfig.json"
git commit -m "Add tsconfig.json to frontend"
git push

git add "frontend/vite.config.ts"
git commit -m "Add vite.config.ts to frontend"
git push

git add "scripts/commit-all-files.sh"
git commit -m "Add commit-all-files.sh to scripts"
git push

git add "scripts/commit-each-file.sh"
git commit -m "Add commit-each-file.sh to scripts"
git push
