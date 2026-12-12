exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS emergency_contacts (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
      name VARCHAR(255) NOT NULL,
      phone VARCHAR(20) NOT NULL,
      relationship VARCHAR(50),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    ALTER TABLE sos_events ADD COLUMN IF NOT EXISTS address TEXT;
    ALTER TABLE sos_events ADD COLUMN IF NOT EXISTS share_token VARCHAR(100);
    ALTER TABLE sos_events ADD COLUMN IF NOT EXISTS share_expires_at TIMESTAMPTZ;

    CREATE INDEX IF NOT EXISTS idx_emergency_contacts_user ON emergency_contacts(user_id);
    CREATE INDEX IF NOT EXISTS idx_sos_events_share_token ON sos_events(share_token);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS emergency_contacts CASCADE;
    ALTER TABLE sos_events DROP COLUMN IF EXISTS share_expires_at;
    ALTER TABLE sos_events DROP COLUMN IF EXISTS share_token;
    ALTER TABLE sos_events DROP COLUMN IF EXISTS address;
  `);
};
