# Hook: Run skeleton tests on save

**Trigger:** file save  
**Glob:** `skeleton/**/*.ts`

**Command:**
```bash
cd skeleton && npm test -- --run 2>&1 | tail -20
```

**Purpose:** Immediately surface any broken rule or domain test when editing skeleton source files.
