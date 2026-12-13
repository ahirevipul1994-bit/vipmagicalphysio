CREATE TABLE clinic_workspace_records (
  collection text NOT NULL CHECK (collection IN ('enquiries', 'appointments', 'finance', 'content', 'settings', 'audit')),
  id text NOT NULL,
  payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (collection, id)
);

CREATE INDEX clinic_workspace_recent ON clinic_workspace_records (collection, created_at DESC);
