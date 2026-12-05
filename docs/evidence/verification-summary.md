# Verification record

Recovered execution results from 5 December 2026 in Asia/Manila.

- Strict TypeScript checks succeeded.
- ESLint succeeded.
- Vitest 5.1.2 ran 16 passing domain/validation tests.
- Vitest 5.1.2 ran 9 passing PostgreSQL integration scenarios in 18.80 seconds.
- The final browser suite ran 7 passing scenarios in 34.6 seconds. Full output is included as browser-tests.txt.
- A clean source copy installed 576 packages with npm ci and successfully generated Prisma 7.10.1, built the web/server release, linted, and ran 16 unit tests.
- Full dependency-audit.json and production-only runtime-audit.json both report zero vulnerabilities.
- The local health endpoint returned {"data":{"status":"ok"}} and Docker reported the existing PostgreSQL container healthy on loopback port 15438.
- Nine application screenshots were generated from the live synthetic demonstration database.

The clean-install/build logs retain third-party deprecation and bundler annotation notices. The report in ../testing.md describes test coverage and its limits.
