# Hire Signal Plus setup plan

1. Prepare a private GitHub repository and keep scheduled workflows disabled during setup.
2. Install Node 24 and Yarn Classic, install locked dependencies and run the type check.
3. Set DB_BACKEND=local and test job collection twice on a small company list. Verify SQLite stores each job once.
4. Confirm target roles, locations and salary. Update keyword filters and scoring rules. Keep personal details out of Git.
5. Test a local scoring option on a few jobs before enabling any paid API.
6. Review results locally, then optionally configure Discord and a Mac schedule.
