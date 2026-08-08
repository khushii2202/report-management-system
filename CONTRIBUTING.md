# Contributing

## Commit Convention

This project follows [Conventional Commits](https://www.conventionalcommits.org/):

| Prefix | Use for |
|---|---|
| `feat:` | New feature |
| `fix:` | Bug fix |
| `chore:` | Tooling, deps, scaffold |
| `docs:` | Documentation only |
| `refactor:` | Code change that neither fixes a bug nor adds a feature |
| `test:` | Adding or updating tests |

## Branch Naming

- `feat/<area>` — new features (e.g. `feat/auth`)
- `fix/<area>` — bug fixes
- `chore/<area>` — maintenance

## Development Workflow

1. Copy `.env.example` to `.env`
2. `docker-compose up -d`
3. `cd server && npm run db:migrate`
4. Start server, worker in separate terminals
