# Daily Dev Solutions

This folder is a public learning log for researching real developer problems and publishing practical solutions.

The goal is not to create fake activity. Each entry should contain a real problem, source links, a researched explanation, and a minimal example that you understand.

## Daily Workflow

1. Generate a draft entry:

   ```bash
   npm run daily:solution
   ```

2. Open the new folder under `daily-dev-solutions/entries/`.
3. Read the linked issue, discussion, or documentation.
4. Replace the placeholders in `README.md`, `notes.md`, and `example.js` with your own researched solution.
5. Commit when the entry is actually useful.

## Useful Commands

Generate from public GitHub/Hacker News signals:

```bash
npm run daily:solution
```

Generate from your own topic:

```bash
npm run daily:solution -- --topic="Supabase auth session is null after refresh" --source="https://supabase.com/docs/guides/auth/sessions"
```

Commit today's completed entry after reviewing and editing it:

```bash
npm run daily:solution -- --commit-today
```

Commit and push today's completed entry:

```bash
npm run daily:solution -- --push-today
```

## Entry Standard

Each daily entry should answer:

- What problem did people run into?
- Why does it happen?
- What is the simplest correct fix?
- How can someone verify the fix?
- Which official docs or source discussions support the answer?

Quality matters more than volume. One clear, tested solution is better than ten empty folders.
