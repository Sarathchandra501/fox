# Rollback Guide — Retired Java, Spring Boot, MySQL & H2 Components

**Archive Date:** 2026-12-15  
**Archive File:** `archive/retired-java-spring-mysql-h2-2026-12-15.tar.gz`

## Archived Components
- `backend/pom.xml` (Spring Boot 3.2.3, Java 17, JJWT 0.11.5, Springdoc, MySQL/H2 starters)
- `backend/src/` (All Java controllers, entities, repositories, security, services, and `application*.properties`)
- `database/` (`schema.sql`, `seed.sql`)
- `scratch/verify_integration.js` (Legacy Java parity check)
- `backend/target/` (Maven build output removed; regenerable via `mvn package`)

## Preserved Active Components (Untouched)
- `backend/dev-server.js`, `backend/db.js`, `backend/mailer.js`, `backend/excelParser.js`, `backend/certificatePdf.js`, `backend/test-api.js`
- `backend/.env` (all secrets preserved)
- `backend/data/digifox.sqlite*` & `backend/uploads/` (all database records & uploaded media preserved)
- `frontend/` & `package.json` shared dependencies (`nodemailer`, `pdfkit`)

## How to Roll Back
1. **Extract Archive:**
   ```bash
   tar -xzf archive/retired-java-spring-mysql-h2-2026-12-15.tar.gz
   ```
2. **Restore `package.json` & `scripts/dev.js`:**
   ```bash
   git checkout -- package.json scripts/dev.js
   ```
   *(Or restore full commit state via `git checkout HEAD -- backend/pom.xml backend/src database scratch/verify_integration.js package.json scripts/dev.js`.)*
