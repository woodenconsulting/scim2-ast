# scim2-ast Monorepo

This repository contains tools for working with SCIM 2.0 filters.

## Packages

- **[scim2-ast](./packages/scim2-ast)**: The core library for parsing, filtering, and stringifying SCIM 2.0 filters.
- **[scim2-ast-mongoose](./packages/scim2-ast-mongoose)**: An adapter to convert SCIM filters to Mongoose/MongoDB queries.

## Development

This project uses [pnpm](https://pnpm.io/) workspaces.

### Install dependencies

```bash
pnpm install
```

### Build all packages

```bash
pnpm -r build
```

### Test all packages

```bash
pnpm -r test
```

### Publish
```
pnpm -r build
pnpm -r exec npm version x.x.x --no-git-tag-version
pnpm -r publish --no-git-checks
```
