# Hook: Update README rule table when a new rule type is added

**Trigger:** file save  
**Glob:** `skeleton/src/rules/*.ts`

**Prompt:**
A new or modified rule file was just saved in `skeleton/src/rules/`. 
Check `skeleton/src/rules/index.ts` for the full current list of registered rules.
Then open `README.md` and update the "Rules Engine" table to reflect the current set of rules 
(name, description, config key). Keep all other README sections unchanged.
