#!/usr/bin/env python3
"""Print a project-bound psql script. Never connect, write a migration or read secrets."""

import argparse
from pathlib import Path
import re
import sys

PRODUCTION = "wsddmmsddghqxymwsgwt"
MIGRATION = Path(__file__).resolve().parents[1] / "supabase/migrations/0018_founder_store.sql"
RECEIPT = "create or replace function public.shelf_receipt("
LIVE_PATTERN = "'^cs_live_[a-zA-Z0-9_]+$'"
TEST_PATTERN = "'^cs_test_[a-zA-Z0-9_]+$'"


def prepare(project_ref: str, mode: str) -> str:
    if mode != "sandbox":
        raise ValueError("Only explicit sandbox mode is permitted.")
    if not re.fullmatch("[a-z0-9]{20}", project_ref) or project_ref == PRODUCTION:
        raise ValueError("A separate sandbox project reference is required.")

    migration = MIGRATION.read_text(encoding="utf-8")
    if migration.count(RECEIPT) != 1:
        raise ValueError("Unexpected receipt definition in 0018.")
    start = migration.index(RECEIPT)
    end = migration.index("end $$;", start) + len("end $$;")
    definition = migration[start:end]
    if definition.count(LIVE_PATTERN) != 1 or definition.count("$$") != 2:
        raise ValueError("Unexpected receipt guard in 0018.")
    sandbox = definition.replace(LIVE_PATTERN, TEST_PATTERN)

    # HOST and USER come from psql's actual connection. A raw SQL editor cannot
    # expand these placeholders. Keep the DDL in the guarded block, even when
    # a client splits statements or continues executing after an earlier error.
    return rf"""-- Disposable Shelf Life Stripe sandbox only. Run the whole file in psql -X.
\set ON_ERROR_STOP on
begin;
set local search_path = '';
set local lock_timeout = '5s';
set local shelflife.connected_host = :'HOST';
set local shelflife.connected_user = :'USER';
do $guard$
declare
  host text := pg_catalog.current_setting('shelflife.connected_host',true);
  login text := pg_catalog.current_setting('shelflife.connected_user',true);
  receipt_ddl constant text := $sandbox_ddl$
{sandbox}
$sandbox_ddl$;
  current_body text;
begin
  if (host = 'db.{project_ref}.supabase.co' or
      (host ~ '^aws-[0-9]+-[a-z0-9-]+\.pooler\.supabase\.com$'
       and login = 'postgres.{project_ref}')) is distinct from true then
    raise exception 'sandbox_project_mismatch';
  end if;
  lock table private.shelf_orders, private.shelf_testers in access exclusive mode;
  if exists (select from private.shelf_orders) or exists (select from private.shelf_testers) then
    raise exception 'sandbox_requires_empty_ledger';
  end if;
  -- Only replace a migrated 0018 function. CREATE OR REPLACE preserves
  -- existing ownership and EXECUTE grants. Refuse a missing or different RPC.
  select prosrc into current_body from pg_catalog.pg_proc
    where oid = pg_catalog.to_regprocedure('public.shelf_receipt(uuid,text,text,integer,text,text)');
  if current_body is distinct from
     pg_catalog.replace(pg_catalog.split_part(receipt_ddl,'$$',2),'^cs_test_','^cs_live_') then
    raise exception 'sandbox_requires_original_0018';
  end if;
  execute receipt_ddl;
end $guard$;
commit;
"""


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--project-ref", required=True)
    parser.add_argument("--mode", required=True, choices=["sandbox"])
    args = parser.parse_args()
    try:
        sql = prepare(args.project_ref, args.mode)
    except ValueError as exc:
        parser.error(str(exc))
    sys.stdout.write(sql)


if __name__ == "__main__":
    main()
