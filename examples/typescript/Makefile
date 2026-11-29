.PHONY: check check-fast

# The full Entry Point. CI calls it for a change; MODE selects its mode:
# change (the default) is validation by change, integral is integral
# validation. The checks, their scopes and the budget live in
# harness/policy.json.
MODE ?= change

check:
	node scripts/run-mode.mjs $(MODE)

# The fast Entry Point: the fast Gates, offline, for the pre-commit hook.
check-fast:
	node scripts/run-mode.mjs fast
